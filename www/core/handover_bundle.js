/**
 * handover_bundle.js – Ein-Klick-Export für das komplette Einsatz-Abschluss- & Übergabe-Paket
 * Bündelt ETB (Fb Fü 2), Funkplan (Fb Fü 45), ASÜ-Nachweis, Gesamtlagebericht & JSON-Backup
 * in einem gemeinsamen Übergabeordner unter Dokumente\THW_FOKUS_Uebergabe\<Einsatz>\
 */

(function() {
  const THW_TEXT_B64 = "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAKgAAAAyCAIAAABH1AfGAAAAAXNSR0IArs4c6QAAAAlwSFlzAAAOxAAADsMB2mqY3AAABC1JREFUeF7tXNty6zAITPr//5x6qo6qAloWSXYcm8x5OTHisosAWZk+H4/XI/J5xcQjqn9kn0+5ZG+Lwuje5t4SoKbhK8xMLrgEAkn8JWiMB5HExzG7xIqto/417dLe2ibU+6aNvcqT3ZGR1z5Ux0gr1UPGnEtlSEkRxn4CkJkAeX96klPE6zkFB2zKt6DXmAUujCEho1O2GBKwuqMW8FkzZGozoeehEEnJQFGWYM8HS/2mtKfXfATk+d3mSoo6ZHroIm4WM9d0L8CQOWw6hLlr92tL2/qvF56QcZXidHNBJAUYN0hVjFgBwfwc4AljIlScBne8qM8mKNUPswAynYyxgjkzc5oBUeTumLdMPtUGpDHEfgLMza4nQggTbyo126cZdusu2ENiLYO7liFXMWJtnxbJpAGpChnNeuzQuE2a0M5vJsLE61mj7T3MvKNJxb2GhM/d+vz+69XzgUmF6aSisLl+CjcYfMqSNoFmia9eatVuACcXAB29V4QZDlZFXQE3O2nPShVeRvyqeE6lBxA5f2TYNVI8im7OJ/EO/qANkUPirgS7Da6XAc+Xyuo2HrdnM8UNzIO94Rn4QD7SQxO5EEekY+Gja10KOYNNkIkllPwjnmxdPT96zYbfGRvorg8hKy2LptumubLK5IZXovnQaqvMgJ+mNvCliGhBqe+NdctPNWRq7yF2wtFVTOkgatP5EeKZ8s7IRI8xezA6ozOU2VFA9KHXdZU3sUmOEF96FTCjH0Xl3SDfLiBiBAHi2PlAVpn4bQd6uONdScnPRWBwx39uwOl5QSCJv2kmJPFJ/E0RuGnYueOT+JsicNOwc8f/XlTz75WvkSnGJc1hgQGswWvt8vqofnq3Hcwt9ZLLj8Pgcg0xIVcl993xd9viIm/uS/zAy3B3z32QwDtLfYFp7D6bhDh07d3qBAtJ0wNi1Sh/3VIAZHqf8OeDiWdaGnOnXhGp8A0MH+ZaoBBcwLcMYbH68wVAfC+WLPVyZy7s/YwqLDPzFJecJB7hs+pGtWdjPjMGGkpZcjri689F3F+YDLOiF0Z/LqAv4815RTeR8k2vhRc39NOSH2Px9oI9HfHDKbzrwh4lM0bBVMsPd0w2mINOEo+4a8uPkCOnM2YCrdUCmDO9dPNDVM1WPomXkPbQdFvPzO4/YK2I63TE16LKFLED8JLHX/VHudr92mvqzBB3cCynI/7g+HsllGnqbqXFE19rWqS7/u88LCL5kngJqWi0A4UHJAToI/PUag3CXMt9Ej8F+ADHTDvgz7Su9z3u3/nKduDNaHsO7i0voYKnYwsZwlr3TB/AFgQUgojw4aI+1SHnjnf3zD8Bt6+3AkJYr3W1bbYZmVgMP9JJ/ABoK5dgXlexrvW8s9SvxC91BRHIHR8E7CriSfxVmAzGkcQHAbuKeBJ/FSaDcXwDPvdg7dwjqLEAAAAASUVORK5CYII=";
  const THW_GEAR_B64 = "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAdMAAAHPCAIAAACHiKcaAAAAAXNSR0IArs4c6QAAAAlwSFlzAAAOxAAADsQBlSsOGwAAJwZJREFUeF7tndlyI7cSREf3//9ZlzJlDs0mu7FU1gIchx8cYSxVJxPZYFOj+fr+/v7DPxCAAAQg4Ejgi+R1pM1W/yHw9ZUCCHePFDJsVsT/NuuXdiEAAQjEEyB54zWgAghAYDcCJO9uimfpN8mrhiw4qGMzAiTvZoLT7oEAzwBM4U+A5PVnzo4QgMDuBEje3R1A/xCAgD8BktefOTtCAAK7EyB5d3cA/UMAAv4ESF5/5uz4hy+1MMHmBEjezQ1A+z8EeBLgA2cCJK8zcLaDAAQg8IfkxQQQgAAEvAmQvN7E2Q8CEIAAyYsHvAnwUtWbOPvlI0Dy5tOEiiAAgdUJkLyrK0x/bQS4ibdxYpQNAZLXhiOrQAACEGgnQPK2s2IkBCAAARsCJK8NR1ZpJMCH+kZQDFubAMm7tr50BwEIZCRA8mZU5V7T7XrIDTGvPOkrwz+ZJSJ5M6rzfGYIXzeFVkL96IX8dfNP10Ykbxcu+eC352SlRJATZIN3vwCI/M3mC5I3iyLnZ4PwzaJT5TrI3zzqkbzxWuxzHnh+OLjtEvI+fnOgPbwFyTuMzmBi1xm4PFEGBbFEcQLtJunyXnEqGcsneWNUGfN9+7mK6YpdQwkM2GPMh6FdLrI5yest5KTXB06Xd4eV96uLd6bySU9WFjysdpLXD72Vv2fOmF+37FSNgJU/q/UdUy/J68Hd3NMVw7dizR7msNjDkK25Vy36W3ANklcuquGpkNfKBgUJKAymWLMgWmHJJK8QrvT6wNkQKldnaZ0NpO6tA1hVKcmrIqs7Eo+KHbZQ0WFdCwIOBiB/LYR6swbJaw/W06wOZ88eUO4VqyD1rNNzr9zuMKuO5DVDeV/I36P+Ow4gK1HkQF/7TPG8T+xAleQ1UznQmuSamYpFFopSPNDkRZRpLZPkbSV1Pi7qJNhUzyqlCISbjfyd9wvJO8swiQvDT+MsR+a3EcgjdBLnt2FLN4rkHZckm/PynMlxpsw8JZBQ4mynoIqDSN4RpdK6LeHJHOEbPQeMvQqkPRG9jbiNJ3n7UOd3WMLUSFhSn+o5RufHmP905FDypwqSt0OL/Na/N1Olzg702w8tpGmhUgNtRfIGwmdrCDQRIMuaMJUaRPJ2yPX93TE4dihnNZa/4e7lpCx0TAxl6l2K5O0lVmZ8uRNbhiyFQmCaAMk7jTDxAhnCN0MNAxIlKTtJGe0AufA2siJ5G0H9DitnrHJHt0+PpUej3cLykrwLi/vbWtQBrv4zRrH1R6m2/nnI0eHXd7lbXAJw5U6Fm8jlyHS5CYznuNz4dKmWczDJO6JLxXwRnYqKKEYkP8wR8bztUxepjomJZKkWIXlH5Ch6NqwORtH2R5Rum2MF9r5bUby2ENrAFx5F8g6Kt+HxKNryoMCj0yYDqC7kycZHeVedR/IOKrfPCanb6aC0RtMGkqg06oF+jUiXXIbkHZRt+UNSusFBUTXTGiOpNPDGHjWAS65K8o7LVveonJyTuk2NC+k1c2HsJG+vifh53l5iK4w/xuv9Z1eJXam6QJbirbU4d94pvUpH1f2eUrqFKfESTF5DAi68A1YieQeg/Z1CbE3hY/ISBEjeARl52zAAjSkQgMAvAWJ3zAok7xg3bDfFjckQ2JwAybu5AWgfAhAIIEDyBkBnSwisQYBXDcM6krzD6HjhMIuO+RDYlgDJu630NA6BKQJceGfwkbwz9JgLAQhAYIQAyTtC7WUOD38DiCwBgZ0I8CcpbNQu8UcqeELYiK1cpYSRbgDw0qQLuPNOAuR7NhuArAKBrQiQvFvJTbMQMCDAhXceIsk7z5AVIAABCPQRIHn7eJ2M5iJghpKFILA6AZJ3dYXpDwKmBLhhmOAkeU0wsggEIACBDgL8VFkHrJahmX8q6O1tJXPBLcBLjzkqklwOLrxWfuPOa0WSdSAAAQi0EiB5W0k1juNS0AiKYRDYmQDJu7P69A6BDgLcKjpgXQ0lea8I8f8hAAEIWBMgea2J8kfa7YmyIgRWI0DyrqYo/UBAQYBXDbZUSV5bnqwGAQhA4JoAyXvNaGAEF4QBaExJSwA/m0tD8pojZUEIQAACFwRIXpVFuCaoyLIuBOoTIHnra0gHEFAS4A6hoEvyKqiyJgQgAIEzAiSv0B9cFoRwWdqFAB4WYSZ5RWBZFgIQgMBHAiSvyhy3X/eX/Df+qTpn3YUI4GGRmCSvBCx+lWBl0QgCmFlBneS1p4pT7ZmyYigBPsCZ4yd5LZFiUEuarJWMAFcKQ0FIXjOY+NIMJQtlJYDJrZQheW1I4kgbjqySngBWN5GI5DXAiBcNILJEHQIYfl6rLMlb9w0pLpx3ISuUI1DX9kmiJkXyPlRMAqX9GNT1X3uPjITAWwLlzJ8qXlIk74uud0D5dc1fIZEBASmBEkfgbZ6EVx6fvCcIMudvuHLSE8XiEGgkkPkgZA6Q+OS9FDjhFTiz2y55MgACtgSyHYfGxIgt++s79JcRjTUfWnKB1yDHc3VCbEyC9qPbJZa6mPayfUZ+glORQ5fQCrwD0AJrjkzeAVLPgoVQm6xZYbjLNc9BqTvqkilVMTewgfWot760zcCALq0H1v80ZYZVVM0F3jac4HZ+jzMjsKHP2pe6uSrKWO1FMvItgYrCOR+QxrcKOQ0WlryGIjnnb04hu94wVGlh8zp5cJ7fukzsYRhEXfWEJW9XlS2D1Q/AKIVaen8Zw4kdgJZ2Sq3Lr/SYqM+4pwdiktdBHluI0oJtS611UG17X3W1Wo9SxWGRfq5VFHxpxYDk9enT8PHoU/ClVJcDap3Py3YYcPwoU4WJ1ZExPMXn6KwKbhco4Gcb/Ju84Ri+CYZU267fY+RwgwN76aaoaUNJp53tNw1qJ9hWO0DVO3n9gc5cHMKrbVF0jTS5d6oGvgwrNagW47WM6QUe21dvtS0EPo0JeNswU+783PbPL7EmaOzU0yuNJTHMgUAV3RsPUfupdGDrs4Vr8jbK4NO59J29Qwu81XWAnHmLKgY4P/WpjqFnQPm9bfDsauDAvFwialU70G/OKWrsVa6KXeqooXUV82lwofPlYxLXO6+JhKJFnp+9ya3s4wwRZ5Y1J1DCD48zleqSa65F+4JOd97kWdbOK3ZkiTM2g0jtk7UBqunNKFtrroNPuPOWsYSDG8qwoNB3BHBIIV94JC+P4nlDcKjmGe6wAj4xUdkhsuTJ69CDCevMi3CcMquTrTbcYqKIOrjkyWtCYdtFqvzk0LYC5Wwc2+TU5bkqbfKqnxv5+c5UyOVlhh5z8c+kB6TxpU3eyc53ns6x2Vl9q95xkRVJ83WEySt9YpiDSLUgByaVHKWLwUsz8ulCTJi8Mw3vPJejsrP6it5xlILq5Jqq5NU9KyYbzjydL0Yyq1O6Nqw1LJ8oylTJO9znthO5mGwrvVvjeMwN9eVGkj89LHpKXDZTd4DbkUgizad+1eVF7dvoTB8bqCE3NltrmLk03HnjDWAuanxLVJCYAH7LII598vJE7dKVY9CFi8EmBHBdL0bzWLNP3t6Wdh7PAdhZ/dje8V4sf+PkNX8yxNKR7o71pXhZ/JIADrxE9DzANtyMk7erk50HY/qd1c/TOz6M0oLkDSCP3QOgs+UHArix3RqG117L5DUsq50FIyEAAQiUI2CZvOWaDymYK0YIdjY9IYAn2+1hdb80S16rgtoRVByJxSuqtkPNONNZZbPkda674naYu6Jq+9SMPxu1NrllmiUvsp3LBp9GWzMskAAubYFvQskseW8VmxTU0nm5MZApJ9m2BeNVnyuUZfLewxflXpQDyLYpVrRxHPtWONtwM07ee8Uo91AOFEXTZ/Oy8a36/iRJXsKXJ9DmybVA+4Sv9P6kSl7Cd4GzRwsQgIDoCSRM3s1f+4oE4yRAwI3A5h62fbH7opo2ebf90L25Zd2igY3UBLZ1srpxj+TlzYP6eLA+BHQE1Bmkq3x4ZYeWnZJ3q/B1kG3YUkyEAATOCficX7/k3SR8fWTj8EDAk8A+rnbr1DV5N//OzfOosBcEbAm4RZJt2e2rSb9PO5bhnbxrf+e2vDvbfczI9QgsbG//1mKSd8k3D/7irXe26QgC/gRCTm5Y8i4WviHi+XuUHTcnsJ7PozqKTF5e+25+jGm/IoGoqDJn5fxi96X+r+8cIE1+2bC5No0L5kDYWOybYWr47XzyVHLDlKqYcXU1M9VwNFX/XbXdk6JKgu+8j67CQQzzrVv5cMtMhEBpAhnObJbkXey1b2lfUjwELglkCK/LIt8OSFJ5ouSt+No3iYpjFmQWBGYIlDN/7IvdF9S5kvdeXBVFq9Q5c7qYC4E1CGQ7rRmTt1D4rmFKuoDAGIFscfapi4R1Jk3e/OGbUMuxw8MsCKxNIOdRzZu8+cN3bb/SHQRaCOTMtUflactLnbxpv3NLK2fLUWEMBHYgkOr7tCPw7Mlb6zu3HQxNjxB4IZDwIpKwpBdoWf4MW4ubk/yxmfyitsB8HqMG+4mYet9GDlHlrWSkJFIWuqjVuPMWAtp42hkGgZUI5HmK5KnkXN9KyZvhtW8VXVc61fQCgRYCyV/svrRQLHm5/LZYkDEQ8CcQeymJ3X2AdsnkHejTZEo5dU26ZhEIQMCcQMnkTfU631wSFoRAUQKBV5NymVAyeUN8GeiqkH7ZFAIQ0BGol7zlHm468VgZAtkIcEFpVKRe8jY2ZjsMP9nyZDUImBOodScrlry14Jp7iwUhkJ8A15QWjYolb0tL5mNwkjlSFoTA5gQqJS8X3s3NSvsQOCdQKCIqJW+I7bjwhmBn09IEODWX8pG8l4gYAAEIQMCYQJnkLfQ5wlgiloNAQQJR194qQVEmeUO8F+WekGbZFAIQcCNA8rqhZiMIQAACvwRqJG+VTxDYCgIQeBCI+shYIi5qJG+Im6N8E9Ism0IAAp4ESF5P2uwFAQhA4IdAgeQt8dkBN0EAAkcCUR8c84dGgeQNMXSUY0KaZVMIQMCZAMnrDJztILAXAS4xb/Umefc6BnQLAQhkIJA9eUPe1/CUzmBNaoDADIGQ6GgvOHvytnfCSAhAICcBrjJHXUjenF6lKghAYGUCX9+5n0f+Hxly85B4UQ25KFKw2LpNzfNYbWbjpb7z+ktlazVWgwAEAglkDpDUyRuoGVtDAAIQ0BEgeXVsWRkCEIDAewIk73+4ZH4xhIUhUJoAh+tZPpK3tJkpHgIQKEmA5C0pG0VDAAItBNJ+yUbytsjHGAhAAAKWBPImr//DivdQls5iLQgcCHDEHkjyJi++hQAEILAqAZJ3VWXpCwIQ+CHg/+m5hXu65L1huv/LPxCAAARMCCRMleDf25AqYbd9CaVWoShYsJik3ssiaqq9NUeZ0zV5s0F/FilKgF6jKMardSnKFiwKs6X9+P9o1seuwuRVG9fWFj64bWu2Wk2tVFG2YLEyWPJr72WbCgObJa/appd0Jgco4E6W5Da9unZuoGw32tZyC/htXrvB5F2A3cspmkdpeyw9V1tPTU96w3tta7kl/darZlPyLkmKl7wPAsvrOxyO0om9Z1VajPPiO1juXN83ybsDFC68zwQ2VNw5aN5uR/JmUMGzhmfF//48b8IfefOEwl4QgAAEpASeMzbdn6SQds7iEIAABDIQIHkzqEANEIDAXgRI3r30plsIQCADAZI3gwrUAAEI7EWA5N1Lb7qFAAQyECB5M6hADRCAwF4EfpOXn+jcS3a6hQAEQglw5w3Fz+YQgMCWBEjeLWWnaQhAIJQAyftn5z/EGeo9Nt+XAIeO5N3X/XQOAQhEESB5o8izLwQgsC8Bkndf7ekcAhCIIkDyRpFnXwhAYF8CJO++2tM5BCAQRYDkjSLPvhCAwL4ESN59tadzCEAgigDJG0WefSEAgX0JkLz7ak/nEIBAFAGSN4o8+0IAAvsSIHn31Z7OIQCBKAIkbxR59oUABPYl8PX9z++u2Pn38/LLO9TqFyUMFmkuqvFKi59c/HYiuPNOMmQ6BCAAgW4CJG83MiZAAAIQmCRA8k4CZDoEIACBbgIkbzcyJkAAAhCYJEDyTgJkOgQgAIFuAiRvNzImQAACEJgkQPJOAmQ6BCAAgW4CJG83MiZAAAIQmCRA8k4CZDoEIACBbgIkbzcyJkAAAhCYJEDyTgJkOgQgAIFuAiRvNzImQAACEJgkQPJOAmQ6BCAAgW4CJG83MiZAAAIQmCRA8k4CZDoEIACBbgK/yVv0N6h2t8sECEAAAgkIcOdNIAIlQAACmxEgeTcTnHYhkIDAzn8hxR0/ybv134SU4AxSAgR2JEDy7qg6PUMAArEESN5Y/uwOAQjsSOBv8t5+vOHx744k6BkCEHAhsOdL3peA/f1b3y+Brw1r8x+qU4tbFC9YLmNhbIAa7FhVtrMuPd+avMeyVsJ3iclWlWyrqaUsihcsIqOqwYrKPll2wOHjybtYFg+wuxHI76GXvpIUPEZbd6JyYklS1Tn2ASlL9GWbs8fVLL9he36Rcf9v/oGAjsDtAN//5R8I6AiIYs0yeY/Ni4rWUWZlCEBASiD5k9ItsrTJSxZLTbzz4s8HOPlh3lmm5L275az2bcMY5cDmxwpmFgQgUJFAqqjxvvO2CMY74hZKO485XnK59u7sh8veE0ZKxuS95KgYwNFVUFWs+UkpFFTQtl0TjR48SV5ba7EaBCCQi0DOH7IieXO5hGrOCZxfmrhS4Z8qBPImb84nVRVdqRMCEMhMIG/y+lPjxuTPvGvHFoFaxnRtymArAkjzTJLktfIV62gJtJ/b9pHailk9AYG0H51J3gTuoAQIQGAzAiTvfwTnupTT/7269I7P2TVVLUyA5F1YXFqDQBYCPAtflCB5s1iTOj4RGDu0Y7NQAQI+BFInb8jbcU6sj/Mad5mRY2ZuY3kMy0wgJEAagaRO3sYeGAYBCECgFgGSt5Zee1U7f2mdX2Ev4ppuUeHIleR94zWMojmArAoBCPwSyJ68md/UYCIpAavnn9U60mZZ3JxA8ujInrzmerBgCQK2cWm7WgmAeYoE/lstSN73FsUueY4ulUBgPQIk73qalu9I8dhTrFkeNA3EESiQvMnf18Rpt+bOuojUrbymEpW7yh8aBZI3ygAc1Cjy7LsMAQ7RJylJ3mVMvkIj6oOqXn8FDejBhcDXd/57+T8gQs6Mgo20EUXBLj783UQK575HaURqPuZw1AW/Nad5F4ojwJ33jGqIbxQyl1jTh7bPLiWAq4sE9Qlhkldtv9f1pQ/kul73rNxzL0N7qcuWOtOQwxpLlUneKFuo7b6GjegCAi8Eog5OVFD0GqBM8vY2lnm81BxRjp8B7l+z/44zfBy+55B6crL3JaeTvDGySo1eLlZiNGDXfwmYuxEHXpqrUvKa++OSzn0ANmoENTYsCm/UvgOUCpU60J3hlKiIGGihUvIOtJd5itQlVc5qbJ2xuzeaU12kuQ/VBTdySz6sWPKauyS5PJQHAQgsSaBY8kZpIHqMSx8kopoNJchQYYYaTpCqy5M60NAqLUvV6qVe8tbie+kYaTvqc3vZHQMyE1B4D8s1Kl4veRsbMx+GpWyR5uGZp5IXwmkLs3WCyWqKp4hJYZ8WKZm85SifSyhtJ+fpzVZVtnpuhlGXpHCdumZpFDovXjJ5EdjZJWwHgeQEymVCmd9Vdhc+nK/ipuDQmq7sgQMZLuKnmvNQUiNSdKquudFpitYat+4aVunOm0TaLr7tg6WOWRtdO2RG3ghInRZOuIrVyyRvEqBJygj393ABmQEmqS1JGV0Sp6o5VTG1v2ErgbLLqW8HSy8jGRhmqOFcpvwVTtpM6rHJ2gyn59cx+533RjAbxGz1GPqVpcIJVHRXzpoTRsezu1Inb05FpYdTeiWJ5Rm7e7tqgXWqt5a6q52w50g10uFe8iZvWmQZfsRiWO/MVIebYmIggfyOyllh0uTNCevZ37oKl7yY6HApQiekWvWmS/qqUX0128Yysr9tSIhpgOzMFOkh8cfrv+MM/PvcijWfdC1yVCFK2UrNdedN/lL8xdnZtJyPG1aIIlDRS+VqThUviZK3nJDSm5HokuJ/oasoqzMlNSKpl6KeVcP7qmk3FpYleZPgaKS2wLA1gJMpUVYs7Z8MxadI3gwghh2sK36BWNHBGdara6JD/eotFC5S19yl0djg8BaCkzfVm5cxCXnn8Imb2tz3TFEky3NH6i6GXdcyUQ2npYa0Y2LDJzJ5S3uab9vSnqhChVU8AhVrPrFEVDthyRvVcKFjeS9Vem3RqaBb+YhFikj6mUbqRjUWafGei6u9+raXmOQNaVWtZdGmKpZ9zJSKKVORfMWaWw6+f1/eyRv7bqVFg5kxIv3KxYqIw4w0k3PNOzJf8KVBhWfUNU9qNDndOZpck3dt5SaFP5+uOEiPHW11sV3tiOUTCimiWu8c1CikVo9dXO3eR3d+yevW0ibKxbbJ7jMEKp6FijWPaeTTqVPy+jQzBtp8lqhZ6UXGqmardT6Jcg5BiqjKtVcBQS2r+RmcXNChX4/kdWhjErT59Iotz9c8v8L8KxdF7jxXNd/j/Armdj1fsFzBJnzUXWuT1/mltQnxzIuoYyVz72vUpj7P5g5RF5xZVml8CZN3Z810n0zNj5bVhU4td3vj7SPHjr2607GqbrPUjQ8XVnqiSG5V8orKrSUhEGrppa62nB/KFSxSUMFBkryKQkVM1csqUEivNmMFj81qh9/bcu/49kruI9X99tajuPAm7HEAi9UUcxrGySt9M2IF0Xkdc83U9fcW3Du+t/6xGB2b1V5bb9e949srUYysVa2CwHFN23CzTF7U8nGA4oLjVjkbKQjYPmY4yCcaWcExS16rghS+DF9TAcf2sL0gai+4feSYCjNtzsxtqba99/aRLfu+jLFtU1rqQHcJp5ggMkvehIBSlWSiVqqOKKaRQCHpC5XaCD/tMLPktX3wpuU1U5i5raXMW6ptGTNDbL7B+RXO61cTuKRn2GB4L5fNJhlgwtwseZNASV5GLXOfV6vuxcTfDu/EYyklNzzlfSJA8tb2hlU81aawa/WG6qufo8tIZMXcMnmtalpGpLeNmFtciv1TteZdSL81kiK6VR5CybAptZprn+ix7iyTd6yCDWdh9HPRDTPlsZFizeSvgBtPFm5sBGX75so4ef393U4t1Uhbu0uxH0u1LT6VLsPFODOxUty57GG86000Tt71AOk6KmT651LVZVtlylE43cr3vTwpmdhSLaVJkXkWsfUPyRuprKH1bW0RCYW9rwiYaG3ovat6+f9vCNgnr4kt9tGqygG416muVm0e9fo+lOZPh1rH+QqzrWDuHPvkzYYsfz1Wx8DcHM7ofOr32UWHbr5+K7/petxhZUnyzptjB/TPPVodBil5qyLXFldKaV5faXmrKjuP/UhGkryrCiDta/MjoTD3J70895J6pnfxzT3Wi0s6XpW825p7Rq3bwZg/G5CfkSDz3BllTayVGY6uthnsJ1WpklcHYvmV58O3HCKRuU84+O8YKMqGjgqk3bi1MHm3Mncj7sZhk0elFvmoaqP2bfTAy7Dhaie9NFbtMrOGsV8SECbv5d4MOCEweWB0jkE1fwLDak66yL/TfXbUJu+wY/YRQBe+JRjGOiR2d7VAxO4kYak9tMk72TnTZw6P1DdI40ZgTMcZ57i1tvNG8uQd883Okrz0vvARyuCNDDWYu31hz5iz+rSg2hjy5L01pu7BTYyojYYPUmbyeWrLU8nRYAO1Dbslyt4J9x3A3tuFR/L21hQ4/kbcAfpAg8M/j5mznQECG07p1W7YJD5s0x4un/ZfP8t+98o7WmbmR/ELg8ylDnyGSNiOl+k6zFqdUsL6n+kfFU9bsI85/e68Pv10HLV/hr59Ducs9dFar2WTt9Mr2Sbj21VLftX9dFfIeQVuxz7pQ7/knSzUdvpd9RPKbgKM9ZX/sJ30lZNtzqou7dH7GL5c0HnA5Ul0rsdtuy+3tw33lmKN0nu6YqttNEFjU0l6aay2sXfzYYUoJSn1UoJexQP76i31sveTAd53Xs/eXl4zRW09I0/L3Eanrtp+C6JaYy6VKvSJ57KXozRRbyEGSp3xlXfyztQ6MHfys4yzGAMNPj5JNObv8BYmE/PzzF9hCaHvbpmBOXlyTewqXcT7bYPPO4cZyY+4V/J6bC+2uogORlpEsYX10jbXWtq+ebWXuGKSV/TCV4dPqvqlSL0DTjgENqJTp5fP5fiElAJLusT19o3BwKzGKeYoQpy5SPI6sDPXu9Fnw8M+MQlpxEGgYVBvJ+ahFFLJDEwfrQ2x+BT8gjQseU2uvc7IDMWecXb73Dzh66xUO6JPI/21fovIv4xJdP5CTyLyL/hOOPIbtuGel3/7Pun+bNOHhQ5spGLNgbgCty6aBpHJO6BW1E+c3Estdxo/XQfKNTJglVpTuPDO6zUQDoEHITh5GzvP81hrLHjeRsusUJdY3cpDzJMEV56sOFch8j3vo7JyV7PJV0vOByPwbW+S0zgD3EHrBS68mYXOGS/Bd95PR2Lgg8PM6eqdm9lnx15yOq+X+arjiV21sjnDJEXyPsxX5ZNCxXe+an8f16/1fDq5BPijK7RjFZVfsiW87BRvGwr57KVUh4+iVnD83zmEm9sKnU7l6hfeZSS2skr7OinuvO3lZhtZyHm6+HgrSiEyl6ZaqZfLZtsHgKWd1XEkyTtD72dudf8p6lesOavT3HxFR6UvvAogcxIVm03yGghWxYV81WYgttESVTyz/AcaIz27lyF5u5HhxXNkpTPlpDWHvpzfCI1Z34HDWGG1ZvENm7Fe+Q+P9Ku25Y+lib5F3zMsL65xFpwux53XmHbOHx58btIkO4ypsVx6AsSurUQkry3P39Uq2nS+5vkVJGKYLjrfY8UL73zXpiKssBjJq1Ix8+WXa69K9eXWzWzj0rBJ3tLyGRc/c7WZmWvchni5mU4rXnjFODddnm/YhMInv1oaftV2udRMWgkV+rz0Q7vL1trLKxq75bRrVyRwJHfeQPjBW3s+GG57vfwb3Px/t09eXipWFGNCgDuvCcb3i3hG21gbJhc66SJjfV3O6pJG12BXGZdN6QZw7TVnS/KaI/1dsPSh6ire50N01+Hvqr/FAfM9zq/QUqdoTBd8UQ2LLUvyqgQ1P/yiQicvdJPTRU2ZLzvZZunYvcEkec0dxXtec6Q/C1aJ3ZNSWw7bZB5J0GsWnfmVF9Vjt5afNfrbr0ry2jMtt2Kh50Q5thQMgbcESF6M8ZHA+bV3nwvvHdDYtXeBC+95+5yfMQIk7xi3s1kVr5BWNVutY6+KxYprd2dBiDVaCZC8raSWH/c2Vj5dbFveAi9P7NFgFyXiex9jnHRK8mKDCwLHWNntPcMzoPZ3Dsu8Z3i0zzPDMCxIXkOYZ28DjbfRLDdztGbmarpRrbpPpyqCrPvnD8mLC64JPF/feM/widclJSL72mrbjCB5LaVe4GiNtTA2yxK971q79csLB3N/kbzmSMsvePJVGxfec3XvfNZ7w1ve0/kaIHnzaZK1op2/WDtq0v5VW1Y9B+va9r4/yOvDNJLXjOdKjmzvpX2kGeg0C7X33j4yTXMUoiVA8mr5sjoEiF08cCRA8uKK9wRa8qJlzNp89ySwZ9e2TiZ5bXgu6cXzppZsecANUBqAxhSSFw9AAALdBHjudiP77wSSdxLg4tM/HTAO3rPwUFr8GAjaI3kNoK4dQ2t3ZyD/hyXgpmO7wMok7wIierdAphyJb8hkw5YNTxrJOwtzB/8997hDv2OegNIYtz1nkbx76k7XEDAgwGN4GCLJO4xur4n3M8ZJO1cdSnudioluSd4JeJslEbHb4hUotVBiDMmLByAAgXECPGnG2JG8Y9xWmHX73WP81sdYIZEgln/g7l/fHL5R/KWf9i+yl+5lVMDIeYvxJ0V6zcSdt5fYCuPf/qWWHB4fabnn+nBOvgvJOyjQkpdEQmHQDW3TTvDy2GtDuM4o3jYMalk3eRsPed0GBxWVTWsEftu/NPP2NmWkKy1M8g6qVfSQDByPop0O6mo3bQB16fAd69eOd7GVSN4RwYqG0eTZKNr1iMATcyYh1w3f+cYnqNebSvKOaFYxg2wPRkUCI0q3zYHtnZMthzb2VUeRvCPKlcsd6ZEoR2NE8sMckB4xSpmYqJZnEZK3W4uKQeN8JCoiOvGBM717JUUZhrDqPsMJJpC83SKUOxKxh6EcrochYrkVDd9waN3nOWgCP8/bB75cjnAS+gTONBrtMqlhXAvJaww01XIZjm6GGlKJ0lVMOXrlriZdchgOJnkNYeZaqtyhTYUPeqnkWK8YkrdD00LPc4KjQ9fcQ8tJWeiYBCpP8gbCZ2sINBEoF75NXe09iOTt0L/KAahSZwf67YcW0rRQqYG2Inn74N9cldxYycvrw83oJwL5lc1/OvIYiuQd0SLtGchZWM6qRoRnzgcCZG6vNUjeXmK/4xNajYAb1PIwLS3JnIXlrMrKDKJ1SN4psHk8l6eSKaBMviKQSuiE948rfln+P8k7qwTmmyXI/E4CGcIX23eK9jqc5J0E+Pflg81CQ6tkOIpDhTNpkECs4rG7DyJLNo3kNRMk6hZQ4hiUKNLMCusuFGXy9YiSvMaaOkeM83bGsFhugoCz9GTuhFZvppK8tjx/VnPzqPPZsyeVcsVCVN1KddsopSMkRZG8Eqz3/JX+o15fWjyLWxFQ28DtGmEFpMo6JK9QKVwrhMvS/xIQhS/ulVqM5JXi/X35YL6H6LCZ1/m8YMWapUAMF7dlS+YaSvNpKZLXAbLxm1/bY+bRP3sUIUDmuglF8rqhtslfYtdPsFI7TRqDzHVWm+R1Bj6Vv5Ony7vVgvuVJjxWPJkb4lOSNwT7SP6OnauY9tg1iECXScjcIJV+tiV5A+GP5G9kuexdgUBL+JK54UqSvOES/Obv+YFpOU7xnVxVsEYXV12m/v9kbhJ5SN4kQvyU8elUEFiJRKpQytEwd2thpDzqkbx5tPit5OWQcFrSKVShoIdtCNyccn19c7JzKrNoVZn/SnCOwqKmy9gWd96MqlATBCCwNgGSd21903XHvTKdJBQUQYDkjaDOnhCAwN4ESN699ad7CEAgggDJG0GdPSEAgb0JkLx760/3/xLgBTRe8CRA8nrSZq8fAmQcPoAAyYsHIAABCHgTIHm9ibMfBCAAAZIXD0AAAhDwJkDyehNnPwhAAAIkLx6AAF/64QFvAiSvN3H248cb8AAESF48AAEIQMCbAMnrTZz9IAABCJC8eAACEICANwGS15s4+0EAAhAgefFADIE8f4Y4TyUxSrBrBAGSN4I6e0IAAnsTIHn31p/uIQCBCAL8DZgR1NnzAwH134/JiwWsl4TA/wHz4FJvIgv4lAAAAABJRU5ErkJggg==";

  function escHtml(str) {
    return String(str || '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function buildEtbHtml(entries, meta, sha256Seal) {
    if (typeof window.buildFbFu2PrintableHtml === 'function') {
      return window.buildFbFu2PrintableHtml(entries, meta, sha256Seal);
    }
    const rows = entries.map(e => `
      <tr>
        <td style="border:1px solid #000; padding:5px; text-align:center; font-weight:bold;">${e.nr}</td>
        <td style="border:1px solid #000; padding:5px; text-align:center;">${escHtml(e.datum)}<br>${escHtml(e.zeit)}</td>
        <td style="border:1px solid #000; padding:5px;">${e.storniert ? `<del>${escHtml(e.text)}</del> [GESTRICHEN: ${escHtml(e.stornoGrund)}]` : escHtml(e.text)}</td>
        <td style="border:1px solid #000; padding:5px;">${escHtml(e.veranlassung || '')}</td>
      </tr>
    `).join('');
    return `<!DOCTYPE html><html lang="de"><head><meta charset="UTF-8"><style>body{font-family:Arial,sans-serif;color:#000;}table{width:100%;border-collapse:collapse;}</style></head><body><h2>Fb Fü 2 – Einsatztagebuch (${escHtml(meta.einsatzName)})</h2><table><thead><tr><th>Nr</th><th>Datum/Zeit</th><th>Darstellung</th><th>Bemerkungen</th></tr></thead><tbody>${rows}</tbody></table><p style="font-family:monospace;font-size:10px;">SHA-256: ${sha256Seal}</p></body></html>`;
  }

  function buildFunkplanHtml(rows, fpMeta, activeMission) {
    const einsatzName = fpMeta.einsatz || (activeMission ? `${activeMission.stichwort} (${activeMission.ort})` : 'Einsatz THW');
    const bodyRows = rows.length === 0
      ? `<tr><td colspan="6" style="border:1px solid #000; padding:10px; text-align:center;">Keine Funkplan-Einträge erfasst.</td></tr>`
      : rows.map((r, idx) => `
          <tr>
            <td style="border:1px solid #000; padding:6px; text-align:center; font-weight:bold;">${idx + 1}</td>
            <td style="border:1px solid #000; padding:6px;">${escHtml(r.einheit)}</td>
            <td style="border:1px solid #000; padding:6px; font-weight:bold;">${escHtml(r.rufname)}</td>
            <td style="border:1px solid #000; padding:6px;">${escHtml(r.kanal)}</td>
            <td style="border:1px solid #000; padding:6px;">${escHtml(r.verkehrsform)}</td>
            <td style="border:1px solid #000; padding:6px;">${escHtml(r.bemerkung || '')}</td>
          </tr>
        `).join('');

    return `<!DOCTYPE html>
<html lang="de">
<head>
  <meta charset="UTF-8">
  <title>Fb Fü 45 – Funkplan</title>
  <style>
    * { -webkit-print-color-adjust: exact !important; print-color-adjust: exact !important; box-sizing: border-box; }
    body { font-family: Arial, Helvetica, sans-serif; color: #000; background: #fff; margin: 0; padding: 8px; }
    table { width: 100%; border-collapse: collapse; border: 1.5px solid #000; }
  </style>
</head>
<body>
  <table>
    <thead>
      <tr>
        <th style="border:1px solid #000; padding:6px 8px; width:85px; text-align:left; font-size:13px;">Fb Fü 45</th>
        <th colspan="4" style="border:1px solid #000; padding:7px; background-color:#0000FF !important; color:#ffffff !important; text-align:center; font-size:16px;">Funkplan</th>
        <th style="border:1px solid #000; padding:4px 6px; width:170px; text-align:center;">
          <div style="display:inline-flex; align-items:center; justify-content:center; gap:5px;">
            <img src="${THW_TEXT_B64}" alt="Technisches Hilfswerk" style="height:20px; width:auto;">
            <img src="${THW_GEAR_B64}" alt="THW" style="height:24px; width:auto;">
          </div>
        </th>
      </tr>
      <tr style="background:#f2f2f2 !important; font-size:11px;">
        <td colspan="4" style="border:1px solid #000; padding:6px;">
          <em>Nur für den Dienstgebrauch</em><br>
          <strong>Funkplan für:</strong> ${escHtml(einsatzName)}
        </td>
        <td colspan="2" style="border:1px solid #000; padding:6px;">
          <strong>Blatt:</strong> ${escHtml(fpMeta.blatt || '1')}<br>
          <strong>Anlage zu:</strong> ${escHtml(fpMeta.anlage || 'Einsatzbefehl')}
        </td>
      </tr>
      <tr style="background:#f2f2f2 !important; font-size:11px;">
        <td colspan="2" style="border:1px solid #000; padding:5px;"><strong>Gültig ab:</strong> ${escHtml(fpMeta.gueltigAb || new Date().toLocaleDateString('de-DE'))}</td>
        <td colspan="2" style="border:1px solid #000; padding:5px;"><strong>von:</strong> ${escHtml(fpMeta.zeitVon || '')} &nbsp; <strong>bis:</strong> ${escHtml(fpMeta.zeitBis || '')} Uhr</td>
        <td style="border:1px solid #000; padding:5px;"><strong>${escHtml(fpMeta.ausfertigungenGes || '2')}</strong> Ausfertigungen</td>
        <td style="border:1px solid #000; padding:5px;"><strong>${escHtml(fpMeta.ausfertigungNr || '1')}.</strong> Ausfertigung</td>
      </tr>
      <tr style="background:#e2e8f0 !important; font-size:11.5px;">
        <th style="border:1px solid #000; padding:6px; text-align:center; width:60px;">Lfd. Nr.</th>
        <th style="border:1px solid #000; padding:6px;">Einheit</th>
        <th style="border:1px solid #000; padding:6px;">Rufname</th>
        <th style="border:1px solid #000; padding:6px;">Kanal / Bedingung</th>
        <th style="border:1px solid #000; padding:6px;">Verkehrsform</th>
        <th style="border:1px solid #000; padding:6px;">Bemerkungen</th>
      </tr>
    </thead>
    <tbody>${bodyRows}</tbody>
  </table>
</body>
</html>`;
  }

  function buildAsueHtml(agtTrupps, agtHistory, agtMeta, activeMission) {
    const combined = [...agtHistory, ...agtTrupps];
    const einsatzName = agtMeta.einsatzName || (activeMission ? activeMission.stichwort : '-');
    const ort = agtMeta.ort || (activeMission ? activeMission.ort : '-');
    const el = agtMeta.einsatzleiter || (activeMission && activeMission.fuehrung ? activeMission.fuehrung.einsatzleiter : '-');

    if (combined.length === 0) {
      return `<!DOCTYPE html>
<html lang="de"><head><meta charset="UTF-8"><style>*{-webkit-print-color-adjust:exact!important;print-color-adjust:exact!important;}body{font-family:Arial,sans-serif;padding:12px;}</style></head>
<body>
  <table style="width:100%; border-collapse:collapse; border:1.5px solid #000;">
    <tr>
      <th style="border:1px solid #000; padding:6px; width:90px; text-align:left;">ASÜ</th>
      <th style="border:1px solid #000; padding:7px; background:#0000FF !important; color:#fff !important; text-align:center; font-size:16px;">Atemschutzüberwachung – Nachweis</th>
      <th style="border:1px solid #000; padding:4px; width:170px; text-align:center;"><img src="${THW_TEXT_B64}" style="height:20px;"> <img src="${THW_GEAR_B64}" style="height:24px;"></th>
    </tr>
    <tr><td colspan="3" style="border:1px solid #000; padding:18px; text-align:center; font-size:13px;">Für den Einsatz <strong>${escHtml(einsatzName)}</strong> (${escHtml(ort)}) wurden keine Atemschutztrupps eingesetzt.</td></tr>
  </table>
</body></html>`;
    }

    const pages = [];
    for (let i = 0; i < combined.length; i += 3) {
      pages.push([combined[i] || null, combined[i + 1] || null, combined[i + 2] || null]);
    }
    const colColors = ['#fde8e8', '#fef9c3', '#e0f2fe'];

    const pagesHtml = pages.map((trio, pageIdx) => {
      const offset = pageIdx * 3;
      const renderPersonCell = (trupp, nameKey, maskeKey, paKey, roleLabel, bg) => {
        if (!trupp) return `<td colspan="4" style="border:1px solid #000; background:${bg}; padding:4px; height:34px;"><div style="font-size:9.5px; color:#555;">${roleLabel}</div></td>`;
        return `
          <td colspan="3" style="border:1px solid #000; background:${bg}; padding:4px 6px; font-size:11px;">
            <div style="font-size:9px; color:#475569; font-weight:bold;">${roleLabel}</div>
            <div style="font-weight:bold;">${escHtml(trupp[nameKey] || '')}</div>
          </td>
          <td style="border:1px solid #000; background:${bg}; padding:2px 4px; font-size:9px;">
            <div>AA: <strong>${escHtml(trupp[maskeKey] || '-')}</strong></div>
            <div>PA: <strong>${escHtml(trupp[paKey] || '-')}</strong></div>
          </td>`;
      };
      const renderMsRow = (label, sublabel, key) => {
        const cells = trio.map((trupp, idx) => {
          const bg = colColors[idx];
          const ms = trupp && trupp.asuMilestones ? trupp.asuMilestones[key] : null;
          return `
            <td style="border:1px solid #000; background:${bg}; padding:4px; text-align:center; font-size:10.5px;">${ms && ms.tf !== '' ? ms.tf : ''}</td>
            <td style="border:1px solid #000; background:${bg}; padding:4px; text-align:center; font-size:10.5px;">${ms && ms.tm1 !== '' ? ms.tm1 : ''}</td>
            <td style="border:1px solid #000; background:${bg}; padding:4px; text-align:center; font-size:10.5px;">${ms && ms.tm2 !== '' ? ms.tm2 : ''}</td>
            <td style="border:1px solid #000; background:${bg}; padding:4px; text-align:center; font-size:10.5px; font-weight:bold;">${ms && ms.zeit ? ms.zeit : ':'}</td>`;
        }).join('');
        return `<tr><td style="border:1px solid #000; padding:4px; text-align:center; background:#f8fafc;"><strong style="font-size:10px;">${label}</strong><div style="font-size:8px; color:#475569;">${sublabel}</div></td>${cells}</tr>`;
      };

      return `<div style="page-break-after:${pageIdx < pages.length - 1 ? 'always' : 'auto'};">
        <table style="width:100%; border-collapse:collapse; border:1.5px solid #000; table-layout:fixed;">
          <tr>
            <th style="border:1px solid #000; padding:6px; width:140px; text-align:left; font-size:12px;">ASÜ</th>
            <th colspan="10" style="border:1px solid #000; padding:6px; background:#0000FF !important; color:#fff !important; text-align:center; font-size:15px;">Atemschutzüberwachung</th>
            <th colspan="2" style="border:1px solid #000; padding:3px; text-align:center;"><img src="${THW_TEXT_B64}" style="height:18px;"> <img src="${THW_GEAR_B64}" style="height:22px;"></th>
          </tr>
          <tr style="background:#f2f2f2 !important; font-size:10.5px;">
            <td colspan="3" style="border:1px solid #000; padding:4px 6px;"><strong>Stand:</strong> ${new Date().toLocaleString('de-DE')}</td>
            <td colspan="3" style="border:1px solid #000; padding:4px 6px;"><strong>Ort:</strong> ${escHtml(ort)}</td>
            <td colspan="3" style="border:1px solid #000; padding:4px 6px;"><strong>EL:</strong> ${escHtml(el)}</td>
            <td colspan="4" style="border:1px solid #000; padding:4px 6px;"><strong>Einsatz:</strong> ${escHtml(einsatzName)} (${escHtml(agtMeta.modus || 'Einsatz')})</td>
          </tr>
          <tr>
            <th style="border:1px solid #000; padding:4px; background:#e2e8f0 !important; font-size:10.5px;">Trupp-Nr.</th>
            <th colspan="4" style="border:1px solid #000; padding:4px; background:${colColors[0]} !important;">${offset + 1}. Trupp</th>
            <th colspan="4" style="border:1px solid #000; padding:4px; background:${colColors[1]} !important;">${offset + 2}. Trupp</th>
            <th colspan="4" style="border:1px solid #000; padding:4px; background:${colColors[2]} !important;">${offset + 3}. Trupp</th>
          </tr>
          <tr>
            <td style="border:1px solid #000; padding:4px; font-weight:bold; font-size:10px; text-align:center;">Funkrufname</td>
            ${trio.map((t, i) => `<td colspan="4" style="border:1px solid #000; padding:4px 6px; background:${colColors[i]}; font-weight:bold; font-size:11px;">${t ? escHtml(t.name) : ''}</td>`).join('')}
          </tr>
          <tr><td rowspan="3" style="border:1px solid #000; padding:4px; font-weight:bold; font-size:10px; text-align:center;">Namen / AA / PA</td>${trio.map((t, i) => renderPersonCell(t, 'tfName', 'tfMaske', 'tfPa', 'Truppführer (TF)', colColors[i])).join('')}</tr>
          <tr>${trio.map((t, i) => renderPersonCell(t, 'tm1Name', 'tm1Maske', 'tm1Pa', 'Truppmann (TM 1)', colColors[i])).join('')}</tr>
          <tr>${trio.map((t, i) => renderPersonCell(t, 'tm2Name', 'tm2Maske', 'tm2Pa', 'Truppmann (TM 2)', colColors[i])).join('')}</tr>
          <tr style="background:#f1f5f9 !important; font-size:10px; font-weight:bold;">
            <td style="border:1px solid #000; padding:3px; text-align:center;">Kontrollpunkte</td>
            ${[0, 1, 2].map(() => `<td style="border:1px solid #000; text-align:center;">TF</td><td style="border:1px solid #000; text-align:center;">TM1</td><td style="border:1px solid #000; text-align:center;">TM2</td><td style="border:1px solid #000; text-align:center;">Zeit</td>`).join('')}
          </tr>
          ${renderMsRow('Anfangsdruck', 'Einsatzbeginn', 'anfang')}
          ${renderMsRow('Einsatzziel', 'Druck', 'einsatzziel')}
          ${renderMsRow('Rückzug spät.', 'Richtwert', 'rueckzugPlan')}
          ${renderMsRow('1. Kontrolle', 'nach 10 Min.', 'kontrolle1')}
          ${renderMsRow('2. Kontrolle', 'nach 20 Min.', 'kontrolle2')}
          ${renderMsRow('Einsatzende', 'Enddruck', 'einsatzende')}
          <tr>
            <td style="border:1px solid #000; padding:4px; font-weight:bold; font-size:10px; text-align:center;">Auftrag / Verlauf</td>
            ${trio.map((t, i) => `<td colspan="4" style="border:1px solid #000; padding:4px; background:${colColors[i]}; font-size:9px; vertical-align:top;">${t ? `<strong>${escHtml(t.ort)}:</strong> ${escHtml(t.auftrag)}<br>${(t.events || []).map(ev => `${ev.zeit}: ${escHtml(ev.text)}`).join('<br>')}` : ''}</td>`).join('')}
          </tr>
          <tr style="background:#f8fafc !important; font-size:10.5px;">
            <td colspan="2" style="border:1px solid #000; padding:5px; font-weight:bold;">ASÜ durchgeführt von:</td>
            <td colspan="4" style="border:1px solid #000; padding:5px;">${escHtml(agtMeta.asueName || '')} (${escHtml(agtMeta.asueFunktion || 'ASÜ')})</td>
            <td colspan="3" style="border:1px solid #000; padding:5px; font-weight:bold;">Dokumentation Atemschutznachweis:</td>
            <td colspan="4" style="border:1px solid #000; padding:5px;">${escHtml(agtMeta.nachweisName || '')}</td>
          </tr>
        </table>
      </div>`;
    }).join('');

    return `<!DOCTYPE html><html lang="de"><head><meta charset="UTF-8"><style>*{-webkit-print-color-adjust:exact!important;print-color-adjust:exact!important;box-sizing:border-box;}body{font-family:Arial,sans-serif;color:#000;margin:0;padding:6px;}</style></head><body>${pagesHtml}</body></html>`;
  }

  function buildLageberichtHtml(data) {
    const { activeMission, einsatzMeta, schadensstellen, units, checkpoints, brUnits, brMeta, kontakteEinsatz, bsTankLogs } = data;
    const title = activeMission ? activeMission.stichwort : (einsatzMeta.stichwort || 'Einsatz THW');
    const ort = activeMission ? activeMission.ort : (einsatzMeta.ort || '-');
    const el = activeMission?.fuehrung?.einsatzleiter || einsatzMeta.leiter || '-';
    const ztr = activeMission?.fuehrung?.zugtruppfuehrer || '-';
    const etbF = activeMission?.fuehrung?.etbFuehrer || '-';
    const fst = activeMission?.fuehrung?.fuehrungsstelle || 'Zugtrupp THW';

    let zf = 0, uf = 0, he = 0;
    units.forEach(u => {
      const m = String(u.staerke || '').match(/(\d+)\/(\d+)\/(\d+)/);
      if (m) { zf += parseInt(m[1], 10); uf += parseInt(m[2], 10); he += parseInt(m[3], 10); }
    });
    brUnits.forEach(u => {
      zf += parseInt(u.zf, 10) || 0;
      uf += parseInt(u.uf, 10) || 0;
      he += parseInt(u.he, 10) || 0;
    });
    const gesamtStaerke = `${zf}/${uf}/${he} = ${zf + uf + he}`;

    return `<!DOCTYPE html>
<html lang="de">
<head>
  <meta charset="UTF-8">
  <title>Gesamtlagebericht – ${escHtml(title)}</title>
  <style>
    * { -webkit-print-color-adjust: exact !important; print-color-adjust: exact !important; box-sizing: border-box; }
    body { font-family: Arial, Helvetica, sans-serif; color: #0f172a; background: #fff; margin: 0; padding: 12px; font-size: 11.5px; line-height: 1.45; }
    h1 { color: #003399; font-size: 18px; margin: 0 0 4px 0; }
    h2 { color: #003399; font-size: 13.5px; border-bottom: 1.5px solid #003399; padding-bottom: 3px; margin: 16px 0 8px 0; text-transform: uppercase; }
    table { width: 100%; border-collapse: collapse; margin-bottom: 10px; }
    th, td { border: 1px solid #334155; padding: 5px 7px; text-align: left; vertical-align: top; }
    th { background: #e2e8f0 !important; font-weight: bold; }
    .head-box { border: 2px solid #003399; padding: 10px 12px; margin-bottom: 12px; background: #f8fafc !important; }
  </style>
</head>
<body>
  <div class="head-box">
    <div style="display:flex; justify-content:space-between; align-items:center;">
      <div>
        <div style="font-size:10.5px; font-weight:bold; color:#475569; text-transform:uppercase;">Technisches Hilfswerk – Einsatzabschluss &amp; Übergabebericht</div>
        <h1>${escHtml(title)}</h1>
      </div>
      <div style="text-align:right;">
        <img src="${THW_TEXT_B64}" style="height:22px;"> <img src="${THW_GEAR_B64}" style="height:26px;"><br>
        <span style="font-size:10.5px; color:#475569;">Erstellt: ${new Date().toLocaleString('de-DE')}</span>
      </div>
    </div>
    <table style="margin-top:8px; margin-bottom:0;">
      <tr>
        <td><strong>Einsatzort:</strong> ${escHtml(ort)}</td>
        <td><strong>Führungsstelle:</strong> ${escHtml(fst)}</td>
        <td><strong>Gesamtstärke:</strong> ${gesamtStaerke}</td>
      </tr>
      <tr>
        <td><strong>Einsatzleiter:</strong> ${escHtml(el)}</td>
        <td><strong>Zugtruppführer:</strong> ${escHtml(ztr)}</td>
        <td><strong>ETB-Führer:</strong> ${escHtml(etbF)}</td>
      </tr>
    </table>
  </div>

  <h2>1. Schadensstellen &amp; Einsatzschwerpunkte (${schadensstellen.length})</h2>
  <table>
    <thead><tr><th style="width:55px;">SK</th><th>Örtlichkeit</th><th>Schadenslage</th><th>Zugeordnete Kräfte</th><th>Auftrag / Maßnahmen</th></tr></thead>
    <tbody>
      ${schadensstellen.length === 0
        ? `<tr><td colspan="5" style="text-align:center; color:#64748b;">Keine Schadensstellen erfasst.</td></tr>`
        : schadensstellen.map(s => `<tr><td><strong>${escHtml(s.nr)}</strong></td><td>${escHtml(s.ort)}</td><td>${escHtml(s.lage)}</td><td>${escHtml(s.units || '-')}</td><td>${escHtml(s.auftrag || '-')}</td></tr>`).join('')
      }
    </tbody>
  </table>

  <h2>2. Eingesetzte Einheiten &amp; Fahrzeuge (${units.length})</h2>
  <table>
    <thead><tr><th>Funkrufname</th><th>Einheit / Typ</th><th>Kfz-Kz.</th><th>FMS</th><th>Stärke</th><th>KF / Führung</th><th>Auftrag / Abschnitt</th></tr></thead>
    <tbody>
      ${units.length === 0
        ? `<tr><td colspan="7" style="text-align:center; color:#64748b;">Keine Einheiten disponiert.</td></tr>`
        : units.map(u => `<tr><td><strong>${escHtml(u.funk)}</strong></td><td>${escHtml(u.typ || u.name || '-')}</td><td>${escHtml(u.fzg || '-')}</td><td>Status ${escHtml(u.status)}</td><td>${escHtml(u.staerke || '-')}</td><td>${escHtml(u.fahrer || '-')} / ${escHtml(u.leader || '-')}</td><td>${escHtml(u.auftrag || '-')}</td></tr>`).join('')
      }
    </tbody>
  </table>

  ${checkpoints.length > 0 ? `
    <h2>3. Streckendienst &amp; Sperrstellen (${checkpoints.length})</h2>
    <table>
      <thead><tr><th>Posten</th><th>Ort</th><th>Status</th><th>Verlauf</th><th>Postenführer</th><th>Fahrzeug</th></tr></thead>
      <tbody>
        ${checkpoints.map(c => `<tr><td><strong>${escHtml(c.name)}</strong></td><td>${escHtml(c.ort)}</td><td>${escHtml(c.status)}</td><td>${escHtml(c.umzug)}</td><td>${escHtml(c.fuehrer)}</td><td>${escHtml(c.fzg)}</td></tr>`).join('')}
      </tbody>
    </table>
  ` : ''}

  ${brUnits.length > 0 ? `
    <h2>4. Bereitstellungsraum: ${escHtml(brMeta.name || 'BR')} (${brUnits.length} Einheiten)</h2>
    <table>
      <thead><tr><th>Funkrufname</th><th>Organisation / Herkunft</th><th>Einheit</th><th>Stärke</th><th>Status</th><th>Ankunft</th></tr></thead>
      <tbody>
        ${brUnits.map(u => `<tr><td><strong>${escHtml(u.furn)}</strong></td><td>${escHtml(u.ov)}</td><td>${escHtml(u.einheit)}</td><td>${u.zf}/${u.uf}/${u.he}</td><td>${escHtml(u.status)}</td><td>${escHtml(u.ankunft || '-')}</td></tr>`).join('')}
      </tbody>
    </table>
  ` : ''}

  <h2>5. Einsatz-Ansprechpartner &amp; Betriebsstoffnachweis</h2>
  <table>
    <thead><tr><th>Ansprechpartner</th><th>Organisation</th><th>Funk / Telefon</th><th>Bemerkung</th></tr></thead>
    <tbody>
      ${kontakteEinsatz.length === 0
        ? `<tr><td colspan="4" style="text-align:center; color:#64748b;">Keine temporären Einsatzkontakte hinterlegt.</td></tr>`
        : kontakteEinsatz.map(k => `<tr><td><strong>${escHtml(k.name)}</strong></td><td>${escHtml(k.org)}</td><td>${escHtml([k.funk, k.tel, k.mobil].filter(Boolean).join(' / '))}</td><td>${escHtml(k.notiz || '-')}</td></tr>`).join('')
      }
    </tbody>
  </table>

  ${bsTankLogs.length > 0 ? `
    <table>
      <thead><tr><th>Zeitpunkt</th><th>Verbraucher</th><th>Kraftstoff</th><th>Menge</th><th>Betriebsstunden</th></tr></thead>
      <tbody>
        ${bsTankLogs.map(l => `<tr><td>${escHtml(l.zeit)}</td><td>${escHtml(l.geraet)}</td><td>${escHtml(l.typ)}</td><td>${escHtml(l.menge)} l</td><td>${escHtml(l.betriebsstunden)}</td></tr>`).join('')}
      </tbody>
    </table>
  ` : ''}
</body>
</html>`;
  }

  /**
   * Hauptfunktion: Erstellt das komplette Einsatz-Abschluss- & Übergabe-Paket (Ein-Klick-Export)
   * Optional kann eine bestimmte missionId übergeben werden (z. B. direkt aus dem Dashboard).
   */
  window.exportCompleteMissionHandoverPackage = async function(targetMissionId = '') {
    const previousMissionId = typeof getActiveMissionId === 'function' ? getActiveMissionId() : '';
    let switchedTemporarily = false;

    if (targetMissionId && targetMissionId !== previousMissionId && typeof loadMissionIntoWorkspace === 'function') {
      if (typeof persistCurrentMissionSnapshot === 'function') persistCurrentMissionSnapshot();
      loadMissionIntoWorkspace(targetMissionId);
      switchedTemporarily = true;
    } else if (typeof persistCurrentMissionSnapshot === 'function') {
      persistCurrentMissionSnapshot();
    }

    try {
      const activeMission = typeof getActiveMissionRecord === 'function' ? getActiveMissionRecord() : null;
      const entries = typeof getCentralEtbEntries === 'function' ? getCentralEtbEntries() : JSON.parse(localStorage.getItem('thw_etb_master_v1') || '[]');
      const etbMeta = typeof getCentralEtbMeta === 'function' ? getCentralEtbMeta() : JSON.parse(localStorage.getItem('thw_etb_meta_v1') || '{}');
      const einsatzMeta = JSON.parse(localStorage.getItem('thw_einsatz_meta') || '{}');
      const schadensstellen = JSON.parse(localStorage.getItem('thw_schadensstellen') || '[]');
      const units = JSON.parse(localStorage.getItem('thw_units_v1') || '[]');
      const checkpoints = JSON.parse(localStorage.getItem('thw_cp_clean_v19') || '[]');
      const helfer = JSON.parse(localStorage.getItem('thw_helfer_clean_v19') || '[]');
      const brUnits = JSON.parse(localStorage.getItem('thw_br_units_v1') || '[]');
      const brMeta = JSON.parse(localStorage.getItem('thw_br_meta_v1') || '{}');
      const agtTrupps = JSON.parse(localStorage.getItem('thw_agt_trupps_v1') || '[]');
      const agtHistory = JSON.parse(localStorage.getItem('thw_agt_history_v1') || '[]');
      const agtMeta = JSON.parse(localStorage.getItem('thw_agt_meta_v1') || '{}');
      const funkplanRows = JSON.parse(localStorage.getItem('thw_funkplan_rows_v1') || '[]');
      const funkplanMeta = JSON.parse(localStorage.getItem('thw_funkplan_meta_v1') || '{}');
      const kontakteEinsatz = JSON.parse(localStorage.getItem('thw_kontakte_einsatz_v1') || '[]');
      const bsTankLogs = JSON.parse(localStorage.getItem('thw_betriebsstoff_log_v1') || '[]');

      const missionTitle = activeMission ? activeMission.stichwort : (etbMeta.einsatzName || einsatzMeta.stichwort || 'Einsatz_THW');
      const dateStamp = new Date().toISOString().slice(0, 10);
      const timeStamp = new Date().toTimeString().slice(0, 5).replace(':', '');
      const safeTitle = missionTitle.replace(/[^a-zA-Z0-9äöüÄÖÜß_-]/g, '_');
      const folderName = `Uebergabe_${dateStamp}_${timeStamp}_${safeTitle}`;

      // 1. SHA-256 Siegel für ETB berechnen
      const etbCoreObj = {
        standard: 'THW-FOKUS-ETB-ARCHIV-V1',
        vorschrift: 'THW-DV 1-100 / FwDV 100 – Unveränderbarer Einsatznachweis',
        erstelltAm: new Date().toISOString(),
        meta: etbMeta,
        anzahlEintraege: entries.length,
        eintraege: entries
      };
      const etbSha256 = typeof computeSha256Hex === 'function'
        ? await computeSha256Hex(JSON.stringify(etbCoreObj))
        : '';

      const etbArchiveObj = {
        ...etbCoreObj,
        integritaet: {
          algorithmus: 'SHA-256',
          pruefsumme: etbSha256,
          hinweis: 'Jede nachträgliche Änderung an dieser Datei führt zu einer abweichenden Prüfsumme.'
        }
      };

      // 2. Komplettsicherung des Einsatzes (JSON)
      const fullBackupObj = {
        standard: 'THW-FOKUS-UEBERGABE-PAKET-V1',
        erstelltAm: new Date().toISOString(),
        einsatzMeta: activeMission || einsatzMeta,
        etb: etbArchiveObj,
        schadensstellen,
        units,
        checkpoints,
        helfer,
        bereitstellungsraum: { meta: brMeta, units: brUnits },
        atemschutz: { meta: agtMeta, aktiveTrupps: agtTrupps, verlauf: agtHistory },
        funkplan: { meta: funkplanMeta, rows: funkplanRows },
        kontakteEinsatz,
        betriebsstoffLogs: bsTankLogs
      };

      const etbHtml = buildEtbHtml(entries, etbMeta, etbSha256);
      const funkplanHtml = buildFunkplanHtml(funkplanRows, funkplanMeta, activeMission);
      const asueHtml = buildAsueHtml(agtTrupps, agtHistory, agtMeta, activeMission);
      const lageberichtHtml = buildLageberichtHtml({
        activeMission, einsatzMeta, schadensstellen, units, checkpoints, brUnits, brMeta, kontakteEinsatz, bsTankLogs
      });

      const manifestText = [
        `THW FOKUS – EINSATZ-ABSCHLUSS- & ÜBERGABEPAKET`,
        `====================================================`,
        `Einsatz:         ${missionTitle}`,
        `Einsatzort:      ${activeMission ? activeMission.ort : (einsatzMeta.ort || '-')}`,
        `Erstellt am:     ${new Date().toLocaleString('de-DE')}`,
        `ETB-Einträge:    ${entries.length}`,
        `ETB SHA-256:     ${etbSha256 || 'n/a'}`,
        ``,
        `Enthaltene Dokumente:`,
        `  01_Einsatztagebuch_Fb_Fue_2.pdf        (Revisionssicherer Vordruck Fb Fü 2, schreibgeschützt)`,
        `  01_Einsatztagebuch_Fb_Fue_2.etb.json   (SHA-256 Prüfdatei nach THW-DV 1-100)`,
        `  02_Funkplan_Fb_Fue_45.pdf              (Aktueller Funkplan Fb Fü 45)`,
        `  03_Atemschutzueberwachung_ASUe.pdf     (ASÜ-Nachweis im A4-Querformat)`,
        `  04_Gesamtlagebericht_und_Uebersicht.pdf (Schadenskonten, Kräfte, BR, Kontakte & Betriebsstoff)`,
        `  05_Einsatz_Komplettsicherung.json      (Vollständiger maschinenlesbarer Einsatz-Snapshot)`
      ].join('\r\n');

      if (window.electronAPI && typeof window.electronAPI.exportMissionHandoverBundle === 'function') {
        const res = await window.electronAPI.exportMissionHandoverBundle({
          folderName,
          etbHtml,
          etbJson: JSON.stringify(etbArchiveObj, null, 2),
          funkplanHtml,
          asueHtml,
          lageberichtHtml,
          missionBackupJson: JSON.stringify(fullBackupObj, null, 2),
          manifestText
        });
        if (res && res.success) {
          alert(
            `Einsatz-Übergabepaket erfolgreich erstellt!\n\n` +
            `Speicherort:\n${res.targetDir}\n\n` +
            `Enthaltene Dateien (${res.filesCreated.length}):\n• ` + res.filesCreated.join('\n• ')
          );
        } else {
          alert('Fehler beim Erstellen des Übergabepakets: ' + (res?.error || 'Unbekannter Fehler'));
        }
      } else {
        // Browser-Fallback: Komplettsicherung als JSON herunterladen
        const blob = new Blob([JSON.stringify(fullBackupObj, null, 2)], { type: 'application/json;charset=utf-8' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `${folderName}_Komplettsicherung.json`;
        a.click();
        URL.revokeObjectURL(url);
        alert('Übergabe-Komplettsicherung als JSON heruntergeladen.');
      }
    } finally {
      if (switchedTemporarily && previousMissionId && typeof loadMissionIntoWorkspace === 'function') {
        loadMissionIntoWorkspace(previousMissionId);
      }
    }
  };
})();
