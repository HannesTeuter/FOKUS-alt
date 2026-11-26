const { execSync } = require('child_process');
const fs = require('fs');
const path = require('path');

const apiKey = process.env.GEMINI_API_KEY;
if (!apiKey) {
  console.error("FEHLER: Kein GEMINI_API_KEY gesetzt!");
  process.exit(1);
}

const changelogJsonPath = path.join(__dirname, '..', 'www', 'changelog.json');
const releaseNotesPath = path.join(__dirname, '..', 'RELEASE_NOTES.md');

let rawVersion = (process.env.TARGET_VERSION || require('../package.json').version).trim();
const targetVersion = rawVersion.startsWith('v') ? rawVersion : 'v' + rawVersion;

//Commits seit dem letzten Tag holen
let gitCommits = '';
try {
  const lastTag = execSync('git describe --tags --abbrev=0 2>/dev/null || echo ""').toString().trim();
  const gitCmd = lastTag 
    ? `git log ${lastTag}..HEAD --oneline --no-merges` 
    : 'git log -n 20 --oneline --no-merges';
  gitCommits = execSync(gitCmd).toString().trim();
} catch (e) {
  gitCommits = 'Allgemeine Fehlerbehebungen und Systemoptimierungen';
}

if (!gitCommits) {
  gitCommits = 'Wartungs- und Stabilitätsupdates.';
}

//Prompt für Gemini vorbereiten
const systemInstruction = `Du bist der technische Dokumentar für die Software THW FOKUS (Führungs- und Lageunterstützungssystem des Technischen Hilfswerks).
Deine Aufgabe: Nimm eine Liste roher Git-Commits und erstelle ein sauberes, professionelles, deutsches Changelog im vorgegebenen Format.
Regeln:
- Antworte AUSSCHLIESSLICH im folgenden Format:
[${targetVersion}]
- Punkt 1
- Punkt 2
- Formuliere technische Details in klares, verständliches Fachdeutsch passend für das THW.
- Fasse ähnliche Commits zusammen.
- Verwende keine einleitenden Worte, kein Markdown-Fettgedrucktes in den Punkten, nur Stichpunkte beginnend mit "- ".`;

async function generateChangelog() {
  const url = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${apiKey}`;

  const payload = {
    contents: [
      {
        role: "user",
        parts: [{ text: `${systemInstruction}\n\nHier sind die Commits:\n${gitCommits}` }]
      }
    ],
    generationConfig: {
      temperature: 0.2
    }
  };

  const response = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload)
  });

  if (!response.ok) {
    const errorText = await response.text();
    throw new Error(`Gemini API Fehler: ${response.status} - ${errorText}`);
  }

  const result = await response.json();
  const generatedText = result.candidates[0].content.parts[0].text.trim();

  console.log("Generiertes Changelog:\n", generatedText);

  // Markdown-Datei für das GitHub-Release schreiben
  fs.writeFileSync(releaseNotesPath, generatedText, 'utf8');

  // Aus dem Text die Stichpunkte extrahieren für www/changelog.json
  const lines = generatedText.split('\n')
    .filter(l => l.trim().startsWith('-'))
    .map(l => l.replace(/^[-\s]+/, '').trim());

  let existingChangelog = [];
  if (fs.existsSync(changelogJsonPath)) {
    try {
      existingChangelog = JSON.parse(fs.readFileSync(changelogJsonPath, 'utf8'));
    } catch (e) {
      existingChangelog = [];
    }
  }

  // Version an oberster Stelle einfügen oder ersetzen
  const entryIndex = existingChangelog.findIndex(e => e.version === targetVersion);
  const newEntry = {
    version: targetVersion,
    date: new Date().toISOString().split('T')[0],
    changes: lines
  };

  if (entryIndex >= 0) {
    existingChangelog[entryIndex] = newEntry;
  } else {
    existingChangelog.unshift(newEntry);
  }

  fs.writeFileSync(changelogJsonPath, JSON.stringify(existingChangelog, null, 2), 'utf8');
}

generateChangelog().catch(err => {
  console.error(err);
  process.exit(1);
});