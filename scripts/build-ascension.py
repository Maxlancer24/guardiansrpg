"""Render the two public Ascension guides using the adjacent bot checkout's prices."""
import ast
import json
from html import escape
from pathlib import Path

WEB = Path(__file__).resolve().parents[1]
GAME = WEB.parent


def constants(file, names):
    result = {}
    for node in ast.parse((GAME / file).read_text(encoding="utf-8-sig")).body:
        if isinstance(node, ast.Assign) and len(node.targets) == 1:
            key = getattr(node.targets[0], "id", "")
            if key in names:
                result[key] = ast.literal_eval(node.value)
    if set(result) != set(names):
        raise ValueError(f"Missing game constants in {file}")
    return result


shop = constants("ascension.py", ["BASIC", "PASSIVE", "ACTIVE", "UNLOCKS", "LOCKED_UNLOCKS", "MEDALS", "EXCHANGES", "OIL_PER_POINT", "VITALITY_REFUND_POINTS_PER_RANK"])
curve = constants("database.py", ["GLOBAL_XP_BASE_MULT", "GLOBAL_XP_BASE_EXP", "GLOBAL_XP_SCALE_START_LEVEL", "GLOBAL_XP_SCALE_EXP"])
catalog = constants("ascension_catalog.py", ["BASIC_DETAILS", "ITEM_TEXT"])
basics = catalog["BASIC_DETAILS"]

# Name and rank-I effect in both languages. Values and rank increments come from the game.
copy = catalog["ITEM_TEXT"]
groups = {
 "BASIC": ("Basic upgrades", "Mejoras básicas", "Each rank adds the listed bonus at the same price.", "Cada rango suma el bono indicado y cuesta lo mismo."),
 "PASSIVE": ("Passive skills", "Habilidades pasivas", "All purchased passives work together. Each triggers once per fight when its condition is met.", "Todas las pasivas compradas funcionan juntas. Cada una se activa una vez por combate al cumplirse su condición."),
 "ACTIVE": ("Active skills", "Habilidades activas", "Find every purchased skill beside your weapon skill in supported battles. Each takes your turn and has its own use per fight.", "Las habilidades compradas aparecen junto a la del arma en los combates compatibles. Cada una ocupa tu turno y tiene un uso propio por combate."),
 "EXCHANGES": ("Exchanges", "Canjes", "Spend points to receive OIL in your wallet.", "Canjea puntos para recibir OIL en tu saldo."),
 "UNLOCKS": ("Account unlocks", "Desbloqueos de cuenta", "One-time purchases shared across seasons.", "Compras únicas que conservas entre temporadas."),
}


def render(es):
    def t(en, spanish):
        return spanish if es else en

    def field(key, label, value=0, minimum=0, extra=""):
        return f'<label>{label}<input id="{key}" type="number" value="{value}" min="{minimum}" step="1" required inputmode="numeric" {extra}></label>'

    cats = []
    for group, (en, spanish, intro, introduccion) in groups.items():
        rows = []
        for key, spec in shop[group].items():
            name_en, name_es, desc_en, desc_es = copy[key]
            name = escape(t(name_en, name_es))
            effect_text = t(desc_en, desc_es)
            if key in shop["LOCKED_UNLOCKS"]:
                effect_text += " " + shop["LOCKED_UNLOCKS"][key]["es" if es else "en"]
            price = spec
            desc = escape(effect_text)
            rank_data = growth = suffix = ""
            if group == "EXCHANGES":
                amount = shop["OIL_PER_POINT"]
                formatted = f"{amount:,}".replace(",", "." if es else ",")
                desc = escape(effect_text.format(formatted))
                rank_data = f' data-base="{amount}" data-step="{amount}" data-effect="{escape(effect_text)}"'
            elif group != "UNLOCKS":
                if group == "BASIC":
                    base = step = basics[key][0]
                else:
                    price, base, step = spec
                    growth = t(f" +{step} each additional rank.", f" +{step} por rango adicional.")
                desc = escape(effect_text.format(base))
                rank_data = f' data-base="{base}" data-step="{step}" data-effect="{escape(effect_text)}"'
                suffix = t(" per rank"," por rango")
            unit = "pt" if price == 1 else "pts"
            rows.append(f'<li data-item="{key}" data-price="{price}" data-kind="{group}"{rank_data}><div><h4>{name}</h4><p>{desc}{growth}</p></div><div class="purchase"><span>{price} {unit}{suffix}</span><button hidden type="button" data-add aria-label="{t("Add","Añadir")} {name}">+</button></div></li>')
        cats.append(f'<section class="shelf" data-group="{group}"><h3>{t(en, spanish)}</h3><p>{t(intro, introduccion)}</p><ul>{"".join(rows)}</ul></section>')
    modes = [
        (t("Global","Global"), t("Story, Boss Raids, War Campaigns and clan sabotage use your global build. Personal XP earned here counts toward Ascension.", "Historia, Boss Raids, campañas de guerra y sabotajes de clan usan tu build global. La XP personal que ganas aquí cuenta para Ascensión.")),
        (t("Season","Temporada"), t("Triads, Loot Drops, Doppel Drops, hordes, regional events and hunts use your season build. Their personal XP raises both levels and counts once toward Ascension.", "Triads, Loot Drops, Doppel Drops, hordas, eventos regionales y hunts usan tu build de temporada. Su XP personal sube ambos niveles y cuenta una vez para Ascensión.")),
        (t("Check the event","Mira el evento"), t("Quests and missions default to global. Their creator can choose seasonal. Vanguard and Battle Royale can also use either level.", "Las quests y misiones son globales por defecto. Su creador puede elegir temporada. Vanguard y Battle Royale también admiten ambos niveles."))
    ]
    name = t("Ascension","Ascensión")
    lang, path, other = ("es","/es/","/") if es else ("en","/","/es/")
    desc = t("Estimate your Ascension points, explore permanent upgrades and plan what to buy at season close.","Calcula tus puntos de Ascensión, descubre las mejoras permanentes y planifica qué comprar al cierre de temporada.")
    rules = {"medals":shop["MEDALS"], "curve":curve}
    medal_names = {"bronze":t("Bronze","Bronce"), "silver":t("Silver","Plata"), "gold":t("Gold","Oro"), "diamond":t("Diamond","Diamante")}
    sections = [("calculator",t("Calculator","Calculadora")),("catalog",t("Reward catalog","Catálogo de premios")),("season",t("Season guide","Guía de temporada"))]
    liora = shop["UNLOCKS"]["liora"]
    return f"""<!doctype html>
<html lang="{lang}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>{name} · The Guardians</title><meta name="description" content="{desc}">
<link rel="canonical" href="https://guardiansrpg.com{path}ascension/">
<link rel="alternate" hreflang="en" href="https://guardiansrpg.com/ascension/"><link rel="alternate" hreflang="es" href="https://guardiansrpg.com/es/ascension/"><link rel="alternate" hreflang="x-default" href="https://guardiansrpg.com/ascension/">
<meta property="og:title" content="{name} · The Guardians"><meta property="og:description" content="{desc}"><meta property="og:type" content="website"><meta property="og:image" content="https://guardiansrpg.com/assets/ascension/liora-v2.webp">
<link rel="icon" href="/favicon.png"><link rel="stylesheet" href="/fonts.css"><link rel="stylesheet" href="/ascension/guide.css"><link rel="stylesheet" href="/encounters.css?v=20261224">
<script id="asc-rules" type="application/json">{json.dumps(rules)}</script><script src="/ascension/guide.js" defer></script></head>
<body><a class="skip" href="#main">{t("Skip to content","Saltar al contenido")}</a>
<header><div class="wrap top"><a class="brand" href="{path}"><img src="/assets/guardians-emblem.png" width="42" height="42" alt="">The Guardians</a>
<nav aria-label="{t("Guide","Guía")}">{''.join(f'<a href="#{key}">{label}</a>' for key,label in sections)}</nav><a class="language" href="{other}ascension/" hreflang="{t("es","en")}" aria-label="{t("Leer en español","Read in English")}">{t("ES","EN")}</a></div></header>
<main id="main"><section class="hero"><div class="wrap hero-inner"><div class="intro"><p class="eyebrow">{t("Valestia • Season progression","Valestia • Progresión de temporada")}</p><h1>{name}</h1>
<p class="lead">{t("At season close, the XP you earned by playing gives you Ascension points. Spend them on permanent upgrades like extra health or a second consumable slot. You can also exchange points for OIL.","Al cierre de temporada, la XP que ganaste jugando te da puntos de Ascensión. Puedes gastarlos en mejoras permanentes, como más vida o un segundo slot de consumibles. También puedes canjear puntos por OIL.")}</p>
<div class="links"><a class="primary" href="#calculator">{t("Estimate my points","Calcular mis puntos")}</a><a href="#catalog">{t("Explore rewards","Explorar premios")}</a></div></div>
<figure><img src="/assets/ascension/liora-v2.webp" width="960" height="640" alt="{t("Liora holding her rose staff","Liora con su báculo de rosas")}" fetchpriority="high"><figcaption><strong>Liora</strong><span>{liora} pts · {t("Coming soon","Próximamente") if "liora" in shop["LOCKED_UNLOCKS"] else t("Exclusive character","Personaje exclusivo")}</span></figcaption></figure></div></section>
<section class="wrap block" id="calculator"><h2>{t("How many points will I earn?","¿Cuántos puntos recibiré?")}</h2>
<p class="sub">{t("Use your profile level and the XP shown within it. If you only know your level, leave partial XP at zero for a minimum estimate.","Usa el nivel de tu perfil y la XP que llevas dentro de ese nivel. Si solo sabes tu nivel, deja la XP parcial en cero para ver el mínimo.")}</p>
<noscript><p>{t("Enable JavaScript to use the calculator and purchase planner. The catalog and season rules are available below.","Activa JavaScript para usar la calculadora y el planificador. El catálogo y las reglas están más abajo.")}</p></noscript>
<div class="calculator"><form id="estimate"><label>{t("Which close?","¿Qué cierre?")}<select id="period"><option value="first">{t("First close · historical progress","Primer cierre · progreso histórico")}</option><option value="later">{t("Later close · personal season XP","Cierres siguientes · XP personal del período")}</option></select></label>
<fieldset id="first-period"><legend>{t("Global profile","Perfil global")}</legend><div class="fields">{field("level",t("Global level","Nivel global"),40,1)}{field("partial",t("XP into this level","XP dentro de este nivel"))}</div>
<details><summary>{t("Add historical medals","Agregar medallas históricas")}</summary><div class="medals">{''.join(field(k,f'{medal_names[k]} · {v} pts') for k,v in shop["MEDALS"].items())}{field("liberation",t("Liberation · 1 pt","Liberación · 1 pt"))}</div></details></fieldset>
<fieldset id="later-period" hidden disabled><legend>{t("Season activity","Actividad de temporada")}</legend>{field("personal",t("Total personal XP earned this season","XP personal total ganada en el período"))}<p>{t("Add the personal XP you earned in global and seasonal activities. Leave out starting XP carried over from a reset, community distributions and admin adjustments.","Suma la XP personal que ganaste en actividades globales y de temporada. Excluye la XP inicial que conservaste en el reset, los repartos comunitarios y los ajustes administrativos.")}</p></fieldset></form>
<div class="result" aria-live="polite" aria-atomic="true"><p class="eyebrow">{t("Projected payout","Estimación al cierre")}</p><div class="amount"><output id="payout">—</output> <span>pts</span></div><div id="breakdown"></div><p id="validation"></p></div></div>
<details class="math"><summary>{t("How the game calculates points","Cómo se calculan los puntos")}</summary><p>{t("Start with total eligible XP, divide by 100, take the square root and round down. For example, 160,000 XP gives 40 points. At the first close only, add 2 per bronze medal, 4 per silver, 8 per gold, 12 per diamond and 1 per Vanguard liberation medal.","Toma toda la XP válida, divídela entre 100, calcula la raíz cuadrada y redondea hacia abajo. Por ejemplo, 160.000 XP dan 40 puntos. Solo en el primer cierre se añaden 2 por bronce, 4 por plata, 8 por oro, 12 por diamante y 1 por medalla de liberación de Vanguard.")}</p></details></section>
<section class="wrap block" id="catalog"><h2>{t("What can I get?","¿Qué puedo conseguir?")}</h2><p class="sub">{t("Put together a wishlist using your estimate. Each purchase in this guide is hypothetical. Unspent points carry over in the game.","Arma un plan de compras con tu estimación. Puedes probar combinaciones aquí. En el juego, el saldo que ahorres pasa a la próxima temporada.")}</p>
<details id="vitality-refund" class="math" open><summary>{t("One-time Vitality refund", "Reembolso único de Vitalidad")}</summary>
<p>{t("If you bought Vitality before the bonus changed from +5 to +3 maximum HP per rank, you can return those ranks once for {price} Ascension points each.", "Si compraste Vitalidad antes de que el bono pasara de +5 a +3 HP máximos por rango, puedes devolver esos rangos una sola vez y recuperar {price} puntos de Ascensión por cada uno.").format(price=shop["VITALITY_REFUND_POINTS_PER_RANK"])}</p>
<p>{t("In Discord, use", "En Discord, usa")} <code>!refund_ascension</code> {t("to see how many Vitality ranks you can return and the exact number of points you will receive. To claim the refund, use", "para ver cuántos rangos de Vitalidad puedes devolver y cuántos puntos recibirás. Para confirmar el reembolso, usa")} <code>!refund_ascension confirm</code>.</p></details>
<div class="catalog-layout"><div><div id="filters" hidden><label>{t("Category","Categoría")}<select id="category"><option value="all">{t("All rewards","Todos los premios")}</option>{''.join(f'<option value="{k}">{t(v[0],v[1])}</option>' for k,v in groups.items())}</select></label><label class="check"><input id="affordable" type="checkbox">{t("Within my remaining points","Dentro de mi saldo disponible")}</label></div>{''.join(cats)}<p id="empty" hidden>{t("No rewards match your filters and remaining points.","Ningún premio coincide con los filtros y el saldo disponible.")}</p></div>
<aside id="planner" hidden><p class="eyebrow">{t("Purchase planner","Plan de compras")}</p><h3>{t("Your selection","Tu selección")}</h3><p id="plan-empty">{t("Use + beside a reward to add it to your plan.","Usa + junto a un premio para sumarlo al plan.")}</p><ul id="selection"></ul><div id="balance" aria-live="polite"></div><p>{t("Purchases open with the first season change. On Discord, use","Las compras se habilitan con el primer cambio de temporada. En Discord, usa")} <code>/ascension</code> {t("to open your private shop, or type","para abrir tu tienda privada o escribe")} <code>!ascension</code> {t("and click","y pulsa")} <strong>{t("Open my shop","Abrir mi tienda")}</strong>.</p><a href="https://guardians-app.discloud.app/dashboard?lang={lang}&amp;view=equipment&amp;section=ascension-shop">{t("Open Ascension shop","Abrir tienda de Ascensión")}</a></aside></div></section>
<section class="wrap block" id="season"><h2>{t("What changes each season?","¿Qué cambia en cada temporada?")}</h2><p class="sub">{t("If your game account is more than 7 days old when the season opens, you start at season level 1. If it is 7 days old or younger, you keep your level and progress toward the next level. The first reset carries over your global progress. Later resets carry over your progress from the season that just ended. Everyone keeps their global level. If you join mid-season, completing the tutorial starts you at season level 10.","Si tu cuenta de juego tiene más de 7 días cuando empieza la temporada, arrancas en nivel de temporada 1. Si tiene 7 días o menos, conservas tu nivel y tu avance hacia el siguiente. En el primer reset se toma tu progreso global. En los siguientes se toma el de la temporada que termina. Todos conservan su nivel global. Si te unes durante la temporada, empiezas en nivel de temporada 10 al completar el tutorial.")}</p>
<p>{t("Until the first season opens, every event uses your global build. You keep your global level, gear, characters and purchases across seasons. Ascension points come from XP you earn by playing.","Hasta que se abra la primera temporada, todos los eventos usan tu build global. Conservas tu nivel global, equipo, personajes y compras entre temporadas. Los puntos de Ascensión se calculan con la XP que ganas jugando.")}</p>
<div class="modes">{''.join(f'<article><h3>{heading}</h3><p>{body}</p></article>' for heading,body in modes)}</div><p>{t("In the player portal or Discord profile, choose Global or Season to save and equip separate builds. Your purchased skills apply to both collections.","En el portal o el perfil de Discord, elige Global o Temporada para guardar y equipar builds por separado. Tus habilidades compradas sirven en ambas colecciones.")} <a href="{path}player-portal/">{t("Player portal guide","Guía del portal")}</a></p></section></main>
<footer><div class="wrap"><a href="{path}">The Guardians · Valestia</a><a href="#main">{t("Back to top","Volver arriba")}</a></div></footer></body></html>
"""


if __name__ == "__main__":
    for spanish, route in [(False, "ascension"), (True, "es/ascension")]:
        target = WEB / route / "index.html"
        target.parent.mkdir(exist_ok=True, parents=True)
        target.write_text(render(spanish), encoding="utf-8", newline="\n")
