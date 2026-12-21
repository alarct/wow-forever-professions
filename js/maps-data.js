// Lazy-loaded Zone Maps & Expert Gathering Phases
import { ROUTE_STYLE_META } from "./constants.js";
import { esc } from "./pricing.js";

export const ZONE_MAP_IMGS = {
  elwynn: "./maps/elwynn.jpg",
  dun_morogh: "./maps/dun_morogh.jpg",
  darkshore: "./maps/darkshore.jpg",
  durotar: "./maps/durotar.jpg",
  mulgore: "./maps/mulgore.jpg",
  tirisfal: "./maps/tirisfal.jpg",
  loch_modan: "./maps/loch_modan.jpg",
  redridge: "./maps/redridge.jpg",
  duskwood: "./maps/duskwood.jpg",
  wetlands: "./maps/wetlands.jpg",
  barrens: "./maps/barrens.jpg",
  stonetalon: "./maps/stonetalon.jpg",
  hillsbrad: "./maps/hillsbrad.jpg",
  arathi: "./maps/arathi.jpg",
  ashenvale: "./maps/ashenvale.jpg",
  thousand_needles: "./maps/thousand_needles.jpg",
  stv: "./maps/stv.jpg",
  desolace: "./maps/desolace.jpg",
  swamp_sorrows: "./maps/swamp_sorrows.jpg",
  badlands: "./maps/badlands.jpg",
  feralas: "./maps/feralas.jpg",
  tanaris: "./maps/tanaris.jpg",
  hinterlands: "./maps/hinterlands.jpg",
  ungoro: "./maps/ungoro.jpg",
  winterspring: "./maps/winterspring.jpg",
  epl: "./maps/epl.jpg",
  azshara: "./maps/azshara.jpg",
};

export const ZONE_MAPS = {
      elwynn: {
        name: "Bosque de Elwynn", lvl: "1–12", continent: "Reinos del Este", faction: "A",
        routes: {
          mining: {
            closed: true,
            loop: [[61,53],[65,45],[72,38],[81,44],[85,58],[82,74],[71,81],[55,83],[39,82],[29,77],[31,64],[39,55],[50,48],[61,53]],
            spots: [
              [61,53,"Mina de Jaspe","Interior y borde norte: Cobre abundante (6-10 vetas)"],
              [72,38,"Ladera Norte Hito","Vetas de Cobre junto a los riscos al norte de Torre Azora"],
              [85,58,"Vega del Este","Laderas orientales cerca del aserradero"],
              [71,81,"Riscos del Sur","Crestas al sur frente al río hacia Bosque del Ocaso"],
              [39,82,"Mina de Fargodeep","Dos niveles de galería interior llenos de Cobre"],
              [29,77,"Linde del Bosque","Cobre en las colinas occidentales antes de bajar a Villanorte"]
            ],
            note: "Circuito clásico Alianza 1–65: limpia la Mina de Jaspe, rodea el este y baja por las laderas sur hasta Fargodeep.",
          },
          herbalism: {
            closed: true,
            loop: [[42,65],[49,64],[58,64],[70,67],[82,66],[83,52],[76,42],[64,46],[52,44],[47,36],[43,48],[42,65]],
            spots: [
              [42,65,"Villadorada","Inicio junto al instructor y posada"],
              [58,64,"Orilla Lago de Cristal","Flor de paz e Hojaplata por todo el perímetro del lago"],
              [82,66,"Asentamiento Vega del Este","Alta densidad de Hojaplata en claros verdes"],
              [76,42,"Lago del Hito","Raíz de tierra temprana en las colinas del lago"],
              [47,36,"Valle de Villanorte","Praderas seguras sin élites para 1–40"],
              [43,48,"Camino Central","Conecta rápidamente de vuelta a Villadorada"]
            ],
            note: "Sigue el perímetro de lagos y praderas sin cruzar los muros de Ventormenta; 1–75 fluido.",
          },
          skinning: {
            closed: true,
            loop: [[42,65],[35,73],[42,84],[56,85],[69,78],[84,74],[81,60],[65,61],[50,62],[42,65]],
            spots: [
              [35,73,"Bosque Oeste","Lobos grises y jabalíes nv. 5–7"],
              [42,84,"Granjas Maclure","Jabalíes de gran respawn constante"],
              [69,78,"Campo de Brackwell","Osos y lobos jóvenes nv. 8–10"],
              [84,74,"Vega del Este Sur","Lobos grises y osos nv. 8–10"],
              [65,61,"Claros Centrales","Ciervos y lobos de camino a Villadorada"]
            ],
            note: "Bucle rápido al sur de la carretera entre Brackwell y Maclure para subir Desuello 1–75 en minutos.",
          },
          fishing: {
            closed: false,
            loop: [[29,61],[32,64],[42,65],[53,66],[74,47],[76,66],[73,77]],
            spots: [
              [29,61,"Lago Espejo","Agua tranquila al noroeste de Villadorada"],
              [53,66,"Lago de Cristal","Junto a Villadorada; sube 1–75 sin moverte"],
              [74,47,"Lago del Hito","Orilla oeste/norte, cardúmenes frecuentes"],
              [73,77,"Río del Este","Tramo sur antes de cruzar a Ocaso"]
            ],
            note: "Quédate en el Lago de Cristal hasta 50–75 y luego pasa al Lago del Hito o Ventormenta.",
          },
          cloth_drops: {
            closed: true,
            loop: [[39,82],[49,85],[69,79],[85,77],[79,60],[61,53],[49,40],[42,56],[39,82]],
            spots: [
              [39,82,"Mina de Fargodeep","Kóbolds en galería (sueltan Lino rápido)"],
              [49,85,"Viñedos / Granja Sur","Bandidos Defias nv. 6–8"],
              [69,79,"Campamento Brackwell","Campamento denso de Defias nv. 8–10"],
              [85,77,"Muro Vega del Este","Secuaces Defias en las ruinas del sureste"],
              [61,53,"Mina de Jaspe","Kóbolds geománticos (velas + Lino)"],
              [49,40,"Abadía de Villanorte","Defias del este si estás nv. 2–5"]
            ],
            note: "Brackwell y el sureste tienen el respawn más denso de Defias en Elwynn.",
          },
          disenchant: {
            closed: true,
            loop: [[39,82],[49,85],[69,79],[85,77],[79,60],[61,53],[49,40],[42,56],[39,82]],
            spots: [
              [49,85,"Defias Viñedos","Misiones y drops frecuentes de objetos verdes"],
              [69,79,"Campamento Brackwell","Cofres y humanoides Defias"],
              [61,53,"Mina de Jaspe","Varios cofres de tesoro dentro de la mina"]
            ],
            note: "Combina misiones Defias con cofres en Jaspe/Fargodeep para verdes tempranos nv. 5–12.",
          },
          default: {
            closed: true,
            loop: [[61,53],[74,46],[84,60],[72,80],[40,82],[30,66],[48,46],[61,53]],
            spots: [
              [61,53,"Mina de Jaspe","Cobre y cofres"],
              [84,60,"Vega del Este","Hierbas y bestias"],
              [40,82,"Mina de Fargodeep","Cobre y Kóbolds"],
              [53,66,"Lago de Cristal","Pesca e instructores en Villadorada"]
            ],
            note: "Ruta circular este-oeste rodeando Villadorada, ambas minas y el Lago de Cristal.",
          },
        },
      },
      dun_morogh: {
        name: "Dun Morogh", lvl: "1–12", continent: "Reinos del Este", faction: "A",
        routes: {
          mining: {
            closed: true,
            loop: [[47,52],[40,43],[44,31],[57,33],[68,38],[79,43],[82,56],[69,56],[55,58],[41,57],[33,51],[33,38],[40,43]],
            spots: [
              [40,43,"Cresta Norte Kharanos","Vetas iniciales en los taludes al noroeste de Kharanos"],
              [57,33,"Ladera Sur de Forjaz","Cobre en las paredes rocosas bajo la puerta de Forjaz"],
              [68,38,"Lago Helm Norte","Crestas rocosas y túneles alrededor del lago este"],
              [79,43,"Paso del Norte-Este","Camino hacia Loch Modan lleno de vetas"],
              [69,56,"Cantera de Gol'Bolar","Interior y borde exterior con 6–8 nodos de Cobre"],
              [33,51,"Cresta Crin de Escarcha","Trols y Cobre en las colinas occidentales"]
            ],
            note: "El bucle por el norte de Gol'Bolar hacia Paso Este y vuelta por Kharanos no tiene competencia y sube 1–75 en una hora.",
          },
          herbalism: {
            closed: true,
            loop: [[47,52],[38,44],[30,42],[27,54],[38,60],[54,58],[71,52],[75,38],[61,38],[47,52]],
            spots: [
              [47,52,"Kharanos","Centro logístico y taberna"],
              [30,42,"Orilla Lago Helado","Hojaplata junto al borde de la nieve y pinos"],
              [38,60,"Praderas Sur Kharanos","Flor de paz muy abundante"],
              [71,52,"Colinas de Gol'Bolar","Hojaplata y algo de Raíz de tierra"],
              [75,38,"Lago Este","Hierbas por toda la ribera este"]
            ],
            note: "Evita los picos altos de montaña al sur; las hierbas salen al pie de los pinos entre Kharanos y los lagos.",
          },
          skinning: {
            closed: true,
            loop: [[47,52],[38,54],[32,62],[28,74],[39,65],[50,59],[63,53],[74,56],[64,44],[47,52]],
            spots: [
              [38,54,"Ladera Oeste","Osos jóvenes y lobos nv. 5–7"],
              [28,74,"Valle de Crestanevada","Lobos y jabalíes iniciales (solo 1–40)"],
              [50,59,"Camino Sur Kharanos","Jabalíes y leopardos de las nieves"],
              [63,53,"Cueva de los Wendigos","Wendigos nv. 8–10 fuera y dentro de la cueva"],
              [74,56,"Montes de Gol'Bolar","Leopardos y osos nv. 8–11"]
            ],
            note: "Los wendigos entre Kharanos y Gol'Bolar son fáciles de desollar sin competir con otros jugadores.",
          },
          fishing: {
            closed: false,
            loop: [[35,41],[31,42],[56,43],[70,38],[77,54]],
            spots: [
              [35,41,"Lago Helado (Las Birras)","El clásico lugar para pescar 1–75 junto a Kharanos"],
              [56,43,"Estanque Central","Charca tranquila entre Kharanos y Forjaz"],
              [70,38,"Lago Este Superior","Peces de agua dulce sin agro de mobs"],
              [77,54,"Lago Sur-Este","Peces y descanso cerca de Gol'Bolar"]
            ],
            note: "Ponte en la orilla oeste del Lago Helado (Las Birras) para subir 1–75 sin agro.",
          },
          cloth_drops: {
            closed: true,
            loop: [[33,52],[43,43],[58,42],[69,56],[79,59],[70,66],[48,60],[33,52]],
            spots: [
              [33,52,"Cueva Crin de Escarcha","Trols de hielo (sueltan Lino rápido)"],
              [43,43,"Campamento Trogg","Troggs y enanos Hierro Negro al norte"],
              [69,56,"Cantera de Gol'Bolar","Troggs en el hoyo y galerías"],
              [79,59,"Aldea Trol Este","Campamento de trols al sureste con respawn rápido"]
            ],
            note: "Alterna los Troggs de Gol'Bolar con la Cueva Crin de Escarcha para acumular Lino rápido.",
          },
          default: {
            closed: true,
            loop: [[47,52],[38,42],[57,34],[75,42],[69,56],[44,58],[33,52],[47,52]],
            spots: [
              [38,42,"Lago Helado","Pesca y Hojaplata"],
              [69,56,"Cantera Gol'Bolar","Minería Cobre y Lino"],
              [75,42,"Paso Este","Cobre y camino a Loch Modan"],
              [33,52,"Cueva Crin Escarcha","Trols y vetas"]
            ],
            note: "Circuito alrededor del valle de Kharanos conectando Lago Helado, Gol'Bolar y Paso Este.",
          },
        },
      },
      darkshore: {
        name: "Costa Oscura", lvl: "10–20", continent: "Kalimdor", faction: "A",
        routes: {
          mining: {
            closed: true,
            loop: [[38,44],[44,36],[52,27],[58,20],[55,32],[51,46],[46,59],[44,75],[40,86],[36,78],[38,60],[38,44]],
            spots: [
              [44,36,"Bashal'Aran","Taludes al pie de la montaña con Cobre y primer Estaño"],
              [58,20,"Ruinas de Mathystra","Riscos del noreste con múltiples vetas en las paredes"],
              [55,32,"Torre de Althalaxx","Crestas orientales subiendo hacia Claro de la Luna"],
              [46,59,"Ameth'Aran","Ruinas y ladera de roca frente al bosque"],
              [44,75,"Páramo de los Ancestros","Cobre y Estaño en las colinas del sur"],
              [40,86,"Espada del Maestro","Rocas al sur junto a la entrada hacia Vallefresno"]
            ],
            note: "Sube pegado a la pared montañosa del este desde Espada del Maestro hasta Mathystra y vuelve por el interior.",
          },
          herbalism: {
            closed: true,
            loop: [[38,44],[39,30],[46,24],[52,32],[46,44],[44,58],[41,76],[36,80],[36,56],[38,44]],
            spots: [
              [39,30,"Bosque Norte Auberdine","Brezospina y Mageroyal entre los árboles"],
              [46,24,"Río Salto","Cardopinto y Raíz de tierra en la ribera"],
              [46,44,"Alrededores Bashal'Aran","Hojaplata, Mageroyal y Brezospina"],
              [44,58,"Ameth'Aran","Alta densidad de Hierba cardenal"],
              [41,76,"Bosque Sur","Brezospina camino al Páramo"]
            ],
            note: "Recorre la franja verde norte-sur sin entrar en el agua del Mar de la Bruma; excelente tramo 50–125.",
          },
          skinning: {
            closed: true,
            loop: [[39,34],[45,25],[48,38],[46,52],[42,72],[38,64],[37,46],[39,34]],
            spots: [
              [39,34,"Osos del Norte","Osos y ciervos lunares nv. 12–15"],
              [45,25,"Sables de Mathystra","Acechasombras y cangrejos de costa"],
              [46,52,"Zancudos Centrales","Zancudos de costa y osos nv. 14–17"],
              [42,72,"Bestias del Sur","Zancudos y osos al sur de Ameth'Aran (Cuero ligero/mediano)"]
            ],
            note: "Limpia las poblaciones de osos y zancudos a ambos lados del camino principal norte-sur.",
          },
          fishing: {
            closed: false,
            loop: [[36,22],[36,34],[36,43],[36,56],[35,72],[34,84]],
            spots: [
              [36,22,"Playa Norte","Bancos de peces e restos flotantes"],
              [36,34,"Roca Costera Norte","Alga estranguladora y peces costeros"],
              [36,43,"Muelle de Auberdine","Punto seguro y cercano al vendedor de cebo"],
              [36,56,"Playa Ameth'Aran","Bancos de Pargo de piedra"],
              [34,84,"Costa Sur","Tramo largo de bancos de peces hasta la frontera"]
            ],
            note: "Recorre toda la línea de playa desde el norte hasta el sur buscando bancos flotantes y pargos.",
          },
          cloth_drops: {
            closed: false,
            loop: [[57,21],[43,36],[44,58],[42,78],[40,86]],
            spots: [
              [57,21,"Ruinas de Mathystra","Nagas nv. 17–20 (sueltan Lino y primeros Paños de lana)"],
              [43,36,"Bashal'Aran","Sátiros y grells nv. 13–16"],
              [44,58,"Ameth'Aran","Altos Elfos fantasmales nv. 15–18 (muy denso en Lino)"],
              [42,78,"Páramo Ancestros","Sectarios Martillo Crepuscular nv. 17–20"]
            ],
            note: "Ameth'Aran y las excavaciones del sur dan el mejor ratio de Lino y primeros drops de Lana.",
          },
          default: {
            closed: true,
            loop: [[38,44],[45,32],[56,22],[52,44],[45,60],[41,82],[37,62],[38,44]],
            spots: [
              [38,44,"Auberdine","Puerto e instructores"],
              [56,22,"Mathystra","Minería y Nagas"],
              [45,60,"Ameth'Aran","Herboristería y Telas"],
              [41,82,"Páramo Ancestros","Estaño/Cobre"]
            ],
            note: "Baja por la carretera y acantilados del este y regresa por la costa pescando o desollando.",
          },
        },
      },
      durotar: {
        name: "Durotar", lvl: "1–12", continent: "Kalimdor", faction: "H",
        routes: {
          mining: {
            closed: true,
            loop: [[46,12],[54,11],[57,24],[56,38],[57,56],[53,68],[44,65],[38,54],[38,34],[40,22],[46,12]],
            spots: [
              [54,11,"Cueva Roca del Cráneo","Galería noreste llena de Cobre (cuidado con el respawn)"],
              [57,24,"Acantilados Este","Vetas en la pared rocosa mirando al mar"],
              [56,38,"Barranco Seco (Cerrotajo)","Taludes junto a la carretera norte de Cerrotajo"],
              [57,56,"Fuerte de Tiragarde","Rocas del borde costero sur-este"],
              [44,65,"Valle de los Retos","Paredes del cañón y Cueva del Aquelarre Filo Ardiente"],
              [40,22,"Risco del Trueno","Meseta oeste ideal para fundir en Cerrotajo u Orgrimmar"]
            ],
            note: "Recorre la franja interior de Durotar (entre el río oeste y el acantilado del mar, sin salir al océano) en sentido horario.",
          },
          herbalism: {
            closed: true,
            loop: [[52,42],[44,41],[37,32],[40,19],[51,22],[54,38],[54,56],[52,70],[45,60],[46,48],[52,42]],
            spots: [
              [52,42,"Cerrotajo","Centro del valle y acceso a instructores"],
              [37,32,"Ribera Río Furia del Sur","Flor de paz e Hojaplata muy juntas en la orilla este"],
              [40,19,"Llanuras de Orgrimmar","Zonas llanas al pie de las murallas sur"],
              [54,56,"Llanura Tiragarde","Hojaplata junto a matorrales secos"],
              [52,70,"Poblado Sen'jin","Alrededores del poblado y camino hacia la costa"]
            ],
            note: "La ribera del Río Furia del Sur y las llanuras alrededor de Cerrotajo dan 1–75 sin rodeos.",
          },
          skinning: {
            closed: true,
            loop: [[52,42],[45,44],[44,60],[50,68],[56,56],[53,36],[46,24],[52,42]],
            spots: [
              [45,44,"Jabalíes Oeste Cerrotajo","Jabalíes y escórpidos nv. 6–8 con gran respawn"],
              [44,60,"Valle de los Retos Norte","Jabalíes moteados y pumas"],
              [50,68,"Llanura de Sen'jin","Tigres y raptores nv. 8–10 camino a Sen'jin"],
              [46,24,"Llanura Norte","Jabalíes temibles y escórpidos camino a Orgrimmar"]
            ],
            note: "Caza alrededor del camino central de Cerrotajo a Sen'jin: bestias pegadas entre sí para desollar 1–75.",
          },
          fishing: {
            closed: false,
            loop: [[36,18],[35,34],[35,44],[58,48],[57,74],[66,79]],
            spots: [
              [36,18,"Río Furia del Sur Norte","Orilla oriental al sur de Orgrimmar"],
              [35,44,"Puente de Los Baldíos","Orilla del río segura cerca de Cerrotajo"],
              [58,48,"Costa Este de Cerrotajo","Playas al este frente al Mare Magnum"],
              [57,74,"Playa de Sen'jin","Junto al instructor de pesca en Sen'jin"],
              [66,79,"Islas del Eco","Bancos de peces alrededor de las islas"]
            ],
            note: "Empieza en Sen'jin (instructor al lado) o en la ribera oeste del Río Furia del Sur.",
          },
          cloth_drops: {
            closed: false,
            loop: [[54,11],[54,48],[58,56],[44,58],[66,80]],
            spots: [
              [54,11,"Roca del Cráneo","Sectarios Filo Ardiente al noreste"],
              [54,48,"Barranco Seco","Jabaespines de Cerrotajo (muy buen drop de Lino)"],
              [58,56,"Fuerte de Tiragarde","Marinos de Kul Tiras nv. 6–9 (cofres y Lino)"],
              [44,58,"Valle de los Retos","Aquelarre Filo Ardiente en la cueva"],
              [66,80,"Islas del Eco","Trols de Escamas Rojas nv. 8–11"]
            ],
            note: "Fuerte de Tiragarde y el Barranco de jabaespines junto a Cerrotajo son las fuentes más rápidas de Lino.",
          },
          disenchant: {
            closed: false,
            loop: [[46,12],[54,11],[58,56],[66,80]],
            spots: [
              [46,12,"Orgrimmar · Sima Ígnea (RFC)","Mazmorra nv. 13–17 con boe verdes constantes"],
              [54,11,"Cueva Roca del Cráneo","Cofres y recompensas verdes de misiones"],
              [58,56,"Fuerte de Tiragarde","Cofres sobre las torres y marinos"]
            ],
            note: "Entre el nivel 5 y 14 limpia las misiones de Roca del Cráneo/Tiragarde y luego entra en Sima Ígnea.",
          },
          default: {
            closed: true,
            loop: [[46,12],[55,14],[56,42],[57,56],[52,70],[42,64],[38,44],[40,22],[46,12]],
            spots: [
              [46,12,"Puerta de Orgrimmar","Acceso a fragua, subasta y Sima Ígnea"],
              [56,42,"Cerrotajo","Hub central de Durotar"],
              [57,56,"Fuerte Tiragarde","Cobre y Lino"],
              [52,70,"Sen'jin","Instructor de pesca y costa"]
            ],
            note: "Recorrido circular por tierra firme desde Orgrimmar bajando por el este hasta Sen'jin y volviendo por el río oeste.",
          },
        },
      },
      mulgore: {
        name: "Mulgore", lvl: "1–12", continent: "Kalimdor", faction: "H",
        routes: {
          mining: {
            closed: true,
            loop: [[39,28],[50,18],[60,24],[62,46],[61,68],[50,79],[38,73],[32,54],[33,36],[39,28]],
            spots: [
              [50,18,"Colinas del Norte","Vetas en los bordes rocosos al noreste de Cima del Trueno"],
              [62,46,"Mina de Ventura","Abundante Cobre dentro y alrededor de la mina goblin"],
              [61,68,"Barranco Cortazarza","Rocas orientales junto al poblado de jabaespín"],
              [50,79,"Mesa de la Nube Roja Sur","Paredes del cañón al sur de Campamento Narache"],
              [38,73,"Excavación Bael'Dun","Riscos del suroeste junto a los enanos"],
              [32,54,"Riscos Crin Pálida","Laderas occidentales sin competencia hasta volver a Cima del Trueno"]
            ],
            note: "Las montañas que encierran el valle de Mulgore forman un anillo perfecto de Cobre.",
          },
          herbalism: {
            closed: true,
            loop: [[47,59],[53,50],[57,36],[46,24],[37,38],[37,58],[43,72],[54,66],[47,59]],
            spots: [
              [47,59,"Poblado Pezuña de Sangre","Hub central junto al lago"],
              [53,50,"Orilla Lago Stonebull","Hojaplata y Flor de paz en todo el contorno del agua"],
              [57,36,"Praderas Noreste","Grandes llanuras verdes con alta visibilidad"],
              [37,58,"Valle Oeste","Flor de paz entre manadas de zancudos"],
              [43,72,"Mesa de la Nube Roja","Hierbas alrededor de las carpas"]
            ],
            note: "El terreno abierto y sin obstáculos hace de Mulgore una de las zonas más rápidas para 1–75 en Herboristería.",
          },
          skinning: {
            closed: true,
            loop: [[47,59],[55,56],[54,68],[44,74],[36,60],[39,42],[48,44],[47,59]],
            spots: [
              [55,56,"Llanura Este Stonebull","Zancudos de las llanuras y pumas"],
              [44,74,"Praderas del Sur","Lobos grises y jabalíes nv. 5–8"],
              [36,60,"Manadas Oeste","Kodos y zancudos agrupados"],
              [39,42,"Pradera Norte","Pumas y lobos camino a Cima del Trueno"]
            ],
            note: "Mulgore es el paraíso del Desuello: manadas enteras de zancudos y lobos a campo abierto.",
          },
          fishing: {
            closed: false,
            loop: [[50,51],[45,56],[44,62],[53,55]],
            spots: [
              [50,51,"Lago Stonebull Norte","Orilla tranquila junto a Pezuña de Sangre"],
              [45,56,"Estanque Central","Junto al instructor de pesca del poblado"],
              [44,62,"Orilla Sur Stonebull","Extremo sur del lago sin mobs agresivos"]
            ],
            note: "Pesca directamente en el Lago Stonebull junto a Pezuña de Sangre para subir 1–75.",
          },
          default: {
            closed: true,
            loop: [[39,28],[58,28],[62,48],[58,72],[38,72],[33,48],[39,28]],
            spots: [
              [39,28,"Cima del Trueno","Capital Tauren y subasta"],
              [62,48,"Mina Ventura","Cobre"],
              [47,59,"Poblado Pezuña de Sangre","Lago de pesca e instructores"],
              [38,72,"Bael'Dun","Riscos y praderas"]
            ],
            note: "Praderas amplias ideales para Flor de paz/Hojaplata, Cobre en las laderas exteriores y Desuello constante.",
          },
        },
      },
      tirisfal: {
        name: "Claros de Tirisfal", lvl: "1–12", continent: "Reinos del Este", faction: "H",
        routes: {
          mining: {
            closed: true,
            loop: [[60,52],[50,39],[46,32],[32,42],[24,54],[34,64],[52,61],[68,59],[82,48],[85,34],[72,32],[58,36],[60,52]],
            spots: [
              [46,32,"Colinas Molinos Agamand","Laderas rocosas del norte alrededor de los molinos"],
              [24,54,"Acantilados Camposanto","Crestas occidentales mirando al mar y Arboleda"],
              [34,64,"Riscos del Suroeste","Borde montañoso sobre el paso a Argénteos"],
              [52,61,"Murallas Norte Entrañas","Vetas de Cobre junto a los muros antiguos"],
              [85,34,"Laderas Escarlata","Colinas norte del Monasterio Escarlata (cuidado con élites)"],
              [72,32,"Cresta Noreste","Acantilados entre Lago Aguasclaras y Monasterio"]
            ],
            note: "Rodea el valle de Rémol siguiendo los taludes norte y los muros de Entrañas; en el noreste evita aggrear dentro del Monasterio.",
          },
          herbalism: {
            closed: true,
            loop: [[60,52],[67,44],[77,46],[76,58],[62,60],[46,56],[33,50],[46,36],[58,38],[60,52]],
            spots: [
              [60,52,"Rémol","Hub central e instructores de la Horda"],
              [67,44,"Lago Aguasclaras","Alta concentración de Hojaplata en las orillas"],
              [76,58,"Bosques del Este","Raíz de tierra y Flor de paz entre árboles"],
              [33,50,"Praderas Camposanto","Flor de paz constante en terreno abierto"],
              [46,36,"Campos de Agamand","Hierbas junto a los caminos"]
            ],
            note: "Bordeando el Lago Aguasclaras y el oeste hacia Camposanto llenas 1–75 rápidamente.",
          },
          skinning: {
            closed: true,
            loop: [[55,50],[42,50],[28,50],[36,38],[54,36],[72,44],[74,56],[55,50]],
            spots: [
              [42,50,"Llanura Oeste Rémol","Murciélagos y lobos nocturnos nv. 4–7"],
              [28,50,"Campos de Camposanto","Lobos y osos nv. 3–6 (respawn instantáneo)"],
              [54,36,"Bosque Norte","Arañas y murciélagos camino al norte"],
              [72,44,"Riberas Este","Murciélagos crepusculares nv. 7–10"]
            ],
            note: "Los murciélagos y lobos al oeste de Rémol dan cuero con un respawn casi inmediato.",
          },
          fishing: {
            closed: false,
            loop: [[67,40],[68,48],[50,51],[37,29]],
            spots: [
              [67,40,"Lago Aguasclaras Norte","Orilla frente al Monasterio"],
              [68,48,"Lago Aguasclaras Sur","Cerca de Rémol; punto más cómodo 1–75"],
              [50,51,"Estanque Oeste de Rémol","Charca tranquila junto a la carretera"],
              [37,29,"Costa Noroeste","Acceso al mar al norte de Agamand"]
            ],
            note: "Lago Aguasclaras está a pasos de Rémol y cubre todo el tramo 1–75.",
          },
          cloth_drops: {
            closed: false,
            loop: [[46,32],[34,46],[58,34],[78,54],[85,33]],
            spots: [
              [46,32,"Molinos de Agamand","No-muertos y ghouls nv. 7–11 (muy rentable en Lino)"],
              [34,46,"Granja Solliden","Cruzada Escarlata nv. 6–8 (alta tasa de Paño de lino)"],
              [58,34,"Hacienda Garren","Poblado de no-muertos al norte"],
              [78,54,"Atalaya Escarlata","Torres Escarlata al sureste"],
              [85,33,"Monasterio Escarlata","Para nivel 28+ (Seda/Lana en mazmorra)"]
            ],
            note: "Granja Solliden y los Molinos de Agamand sueltan stacks de Lino en pocos minutos.",
          },
          default: {
            closed: true,
            loop: [[60,52],[46,32],[32,48],[52,60],[78,54],[84,36],[67,44],[60,52]],
            spots: [
              [46,32,"Molinos Agamand","Lino y vetas norte"],
              [67,44,"Lago Aguasclaras","Pesca y Hojaplata"],
              [34,46,"Granja Solliden","Paño de lino"],
              [62,67,"Entrañas","Capital y subasta"]
            ],
            note: "Combina Molinos Agamand para Lino con la vuelta por Aguasclaras y las murallas de Entrañas.",
          },
        },
      },
      loch_modan: {
        name: "Loch Modan", lvl: "10–20", continent: "Reinos del Este", faction: "A",
        routes: {
          mining: {
            closed: true,
            loop: [[35,48],[32,24],[45,14],[62,18],[74,26],[79,48],[72,68],[56,80],[34,72],[28,54],[32,24]],
            spots: [
              [32,24,"Mina Arroyo de Plata","Cobre y primeros Estaños dentro y en la entrada"],
              [45,14,"Presa de las Tres Cabezas","Laderas oeste de la presa (muy ricas en Estaño/Plata)"],
              [62,18,"Taludes Noreste","Colinas rocosas frente al lago"],
              [74,26,"Fortaleza de Mo'grosh","Montañas este (ogros nv. 17–20 + Estaño)"],
              [72,68,"Excavación de Ironband","Vetas alrededor del hoyo y cueva sur"],
              [34,72,"Cueva Kobold Suroeste","Cobre/Estaño en la pared montañosa del sur"]
            ],
            note: "El mejor anillo Alianza para subir Minería 65→125 (Estaño y Plata) bordeando todo el perímetro montañoso del lago.",
          },
          herbalism: {
            closed: true,
            loop: [[35,48],[36,30],[46,20],[62,30],[68,48],[68,66],[48,74],[34,64],[35,48]],
            spots: [
              [35,48,"Thelsamar","Base principal Alianza"],
              [36,30,"Praderas Noroeste","Mageroyal y Brezospina entre colinas"],
              [62,30,"Orilla Noreste del Lago","Cardopinto y hierbas verdes"],
              [68,66,"Valle de Ironband","Mageroyal y Hierba cardenal"],
              [48,74,"Pradera Sur del Lago","Hierbas por el extremo sur sin agua"]
            ],
            note: "Bordeando las praderas que rodean el lago coges Mageroyal, Brezospina e Hierba cardenal constantemente.",
          },
          skinning: {
            closed: true,
            loop: [[36,38],[42,26],[64,34],[72,50],[66,64],[42,68],[34,54],[36,38]],
            spots: [
              [36,38,"Bosques Norte Thelsamar","Osos negros y jabalíes nv. 12–14"],
              [64,34,"Ribera Este del Lago","Crocoliscos y águilas de presa"],
              [66,64,"Llanura Sureste","Osos y jabalíes cerca de Ironband"],
              [42,68,"Colinas del Sur","Zorros, lobos y aves nv. 14–16"]
            ],
            note: "Entre Thelsamar y la orilla este del lago hay osos y crocoliscos para Cuero ligero/mediano.",
          },
          fishing: {
            closed: false,
            loop: [[43,36],[47,18],[54,36],[58,58],[51,66]],
            spots: [
              [43,36,"Orilla Oeste Thelsamar","Frente al poblado; peces de lago 50–125"],
              [47,18,"Bajo la Presa","Orilla norte con mucha paz"],
              [54,36,"Islas del Lago","Cardúmenes en las islas centrales"],
              [58,58,"Orilla Sureste","Pesca tranquila frente a Ironband"]
            ],
            note: "Pescando en la orilla del Loch desde Thelsamar hasta el sur subes sin peligro hasta 125–150.",
          },
          default: {
            closed: true,
            loop: [[35,48],[32,24],[47,14],[74,26],[72,66],[36,68],[35,48]],
            spots: [
              [32,24,"Mina Arroyo de Plata","Cobre y Estaño"],
              [47,14,"Presa","Estaño y Plata"],
              [74,26,"Mo'grosh","Vetas de nivel 17+"],
              [72,66,"Excavación Ironband","Vetas y bestias"]
            ],
            note: "Anillo perimetral completo alrededor de Loch Modan con alta densidad de Estaño y Plata.",
          },
        },
      },
      redridge: {
        name: "Montañas Crestagrana", lvl: "15–25", continent: "Reinos del Este", faction: "A",
        routes: {
          mining: {
            closed: true,
            loop: [[30,45],[22,30],[28,20],[38,14],[52,32],[68,36],[80,46],[74,68],[54,74],[32,70],[22,58],[30,45]],
            spots: [
              [28,20,"Cavernas de Rethban","Interior y entrada cargados de Estaño y Hierro temprano"],
              [38,14,"Riscos del Norte","Crestas hacia Estepas Ardientes (Plata/Estaño)"],
              [52,32,"Aserradero de Alther","Vetas junto al camino este y la colina"],
              [80,46,"Torre de Ilgalar","Acantilados al noreste con Estaño y Hierro"],
              [74,68,"Laderas del Sureste","Colinas rocosas junto al campamento orco"],
              [32,70,"Riscos del Suroeste","Vetas en el paso desde Bosque de Elwynn"]
            ],
            note: "Las Cavernas Rethban + todo el arco de montañas norte/este son excelentes para 90–160 (Estaño, Plata y primer Hierro).",
          },
          herbalism: {
            closed: true,
            loop: [[30,45],[44,37],[58,41],[72,52],[72,68],[50,70],[34,64],[24,54],[30,45]],
            spots: [
              [30,45,"Villa del Lago","Punto de partida e instructor"],
              [44,37,"Orilla Norte del Lago","Brezospina y Mageroyal al borde del agua"],
              [58,41,"Praderas de Petravista","Hierba cardenal abundante"],
              [72,68,"Valle del Sureste","Acero vivo y Musgo de tumba en colinas"],
              [34,64,"Ribera Sur del Lago","Hierbas seguras rodeando el lago"]
            ],
            note: "Rodea el Lago Sempiterno sin cruzar nadando y sube a las praderas orientales hacia Petravista.",
          },
          fishing: {
            closed: false,
            loop: [[24,50],[38,54],[52,56],[73,63]],
            spots: [
              [24,50,"Muelle Villa del Lago","Bancos constantes y fácil acceso"],
              [38,54,"Centro del Lago","Pargo y sabiola en orillas sur/norte"],
              [52,56,"Orilla de Petravista","Extremo este del lago"],
              [73,63,"Río del Sureste","Recodo del río detrás de la fortaleza"]
            ],
            note: "Todo el Lago Sempiterno es seguro para pescar de 75 a 150+.",
          },
          cloth_drops: {
            closed: false,
            loop: [[28,20],[54,42],[67,54],[80,48],[74,72]],
            spots: [
              [28,20,"Cavernas Rethban","Gnolls nv. 16–20 (Paño de lana frecuente)"],
              [67,54,"Fuerte de Petravista","Orcos Roca Negra nv. 18–23 (mucha Lana)"],
              [80,48,"Torre de Ilgalar","Hechiceros y gnolls del este"],
              [74,72,"Campamentos Sur","Orcos y gnolls de fácil respawn"]
            ],
            note: "Fuerte de Petravista y las Cavernas Rethban son top Alianza para Paño de lana (18–24).",
          },
          default: {
            closed: true,
            loop: [[28,20],[52,32],[76,46],[72,70],[34,68],[24,48],[28,20]],
            spots: [
              [28,20,"Cavernas Rethban","Estaño y Gnolls"],
              [67,54,"Petravista","Lana y vetas este"],
              [80,48,"Torre Ilgalar","Hierro temprano"],
              [24,50,"Villa del Lago","Pesca y posada"]
            ],
            note: "Zona muy compacta con alto rendimiento de Estaño, Hierro temprano, Mageroyal y Lana.",
          },
        },
      },
      duskwood: {
        name: "Bosque del Ocaso", lvl: "18–30", continent: "Reinos del Este", faction: "A",
        routes: {
          cloth_drops: {
            closed: false,
            loop: [[21,39],[21,54],[22,68],[38,71],[50,72],[62,74],[78,66],[74,46]],
            spots: [
              [21,39,"Cementerio Cerro del Cuervo","Esqueletos y necrófagos nv. 19–24 (top Paño de lana)"],
              [21,54,"Poblado Cerro del Cuervo","Huargen y no-muertos alrededor de las casas"],
              [22,68,"Granja de la Mancha","No-muertos rápidos de limpiar"],
              [38,71,"Colina de Vul'Gol","Ogros nv. 25–28 (Lana + Seda temprana)"],
              [62,74,"Granja de los Huargen","Huargen y horrores nocturnos nv. 23–26"],
              [78,66,"Cementerio Jardín Sereno","Esqueletos junto a Villa Oscura"]
            ],
            note: "Cerro del Cuervo (oeste) para 18–24 y Vul'Gol + Huargen del sur para 24–29; sin salir del camino.",
          },
          default: {
            closed: true,
            loop: [[21,39],[32,68],[50,72],[72,70],[76,46],[58,34],[32,36],[21,39]],
            spots: [
              [21,39,"Cerro del Cuervo","Paño de lana en esqueletos"],
              [38,71,"Colina Vul'Gol","Ogros (Lana/Seda)"],
              [62,74,"Granja Oeste","Huargen y Cuero mediano"],
              [74,46,"Villa Oscura","Instructores e intendente"]
            ],
            note: "Sigue el perímetro de las granjas y cementerios por las carreteras para evitar las arañas del centro.",
          },
        },
      },
      wetlands: {
        name: "Los Humedales", lvl: "20–30", continent: "Reinos del Este", faction: "A",
        routes: {
          mining: {
            closed: true,
            loop: [[49,17],[61,24],[72,38],[82,52],[86,62],[72,68],[54,72],[48,54],[38,48],[26,50],[28,36],[42,26],[49,17]],
            spots: [
              [49,17,"Colinas de Dun Modr","Acantilados al norte cerca del puente"],
              [61,24,"Riscos Noreste","Camino hacia Arathi y cueva raptor"],
              [82,52,"Paso Grim Batol","Cañón oriental con alta concentración de Hierro y Plata"],
              [54,72,"Puertas de Dun Algaz","Túneles del sur con Estaño/Hierro"],
              [38,48,"Excavación de Whelgar","Vetas alrededor de la excavación y grutas"],
              [26,50,"Riscos de Menethil","Taludes rocosos antes de cruzar el puente a la costa"]
            ],
            note: "La ladera oeste del cañón de Grim Batol junto con Whelgar y Dun Algaz es el núcleo de Estaño/Hierro 120–175.",
          },
          herbalism: {
            closed: true,
            loop: [[16,52],[24,36],[38,32],[52,32],[64,44],[62,60],[44,60],[30,54],[16,52]],
            spots: [
              [16,52,"Costa Puerto Menethil","Alga estranguladora en las aguas poco profundas al norte del puerto"],
              [24,36,"Canales de Marisma","Brezospina e Hierba cardenal entre isletas"],
              [52,32,"Pantano Central","Brezospina abundante junto al cruce del río"],
              [64,44,"Bosque Este","Raíz de vida (Liferoot) junto a las orillas del agua"],
              [44,60,"Pantano Sur","Acero vivo en los taludes al sur del río"]
            ],
            note: "Combina las marismas del centro (Brezospina + Raíz de vida en agua) con Alga estranguladora en la costa oeste.",
          },
          skinning: {
            closed: true,
            loop: [[24,46],[36,38],[54,40],[64,48],[58,60],[42,58],[24,46]],
            spots: [
              [24,46,"Crocoliscos del Oeste","Crocoliscos jóvenes nv. 21–24 (Cuero mediano rápido)"],
              [36,38,"Humedal Central","Crocoliscos gigantes y aves"],
              [64,48,"Cresta de los Raptores","Nidos de raptores Sarltooth (mucho Cuero mediano y pesado)"],
              [58,60,"Marisma Sur","Crocoliscos y bestias entre los ríos"]
            ],
            note: "Las zonas de crocoliscos y raptores al oeste de Grim Batol suben Desuello 110→175 sin parar.",
          },
          fishing: {
            closed: false,
            loop: [[10,58],[14,42],[24,26],[49,38],[59,54]],
            spots: [
              [10,58,"Muelles de Puerto Menethil","Peces de agua salada y barcos con restos"],
              [14,42,"Bahía Norte de Menethil","Bancos de Pargo y Sabio"],
              [24,26,"Estuario Noroeste","Desembocadura con cardúmenes costeros"],
              [49,38,"Cruce del Río Central","Pesca de agua dulce 100–175"]
            ],
            note: "Muelles de Puerto Menethil y las aguas del estuario al norte permiten pescar hasta 175+.",
          },
          cloth_drops: {
            closed: false,
            loop: [[48,18],[38,46],[58,38],[64,62],[78,66]],
            spots: [
              [48,18,"Dun Modr","Enanos Hierro Negro nv. 24–28 (Paño de lana y Seda temprana)"],
              [38,46,"Excavación Whelgar","Raptores y arqueólogos"],
              [58,38,"Campamentos Mosshide","Gnolls de la marisma nv. 22–26 (muy buena Lana)"],
              [64,62,"Campamento Faucedraco","Orcos nv. 25–28 (Lana + Seda)"]
            ],
            note: "Dun Modr y los gnolls Mosshide del norte-centro tienen excelente tasa de Paño de lana.",
          },
          disenchant: {
            closed: false,
            loop: [[48,18],[58,38],[64,62],[78,66]],
            spots: [
              [48,18,"Dun Modr","Enanos Hierro Negro + cofres con verdes nv. 22–28"],
              [58,38,"Aldeas Mosshide","Cofres en los campamentos gnoll"],
              [64,62,"Faucedraco","Catapultas orcas con cofres y drops frecuentes"]
            ],
            note: "Las piezas verdes nv. 21–28 de los campamentos gnolls y orcos ya dan Soul Dust y Lesser Astral Essence.",
          },
          default: {
            closed: true,
            loop: [[49,17],[66,34],[78,56],[54,70],[36,52],[22,42],[49,17]],
            spots: [
              [10,58,"Puerto Menethil","Pesca y barco a Kalimdor"],
              [38,48,"Whelgar","Minería Estaño/Hierro"],
              [64,48,"Cresta Raptores","Desuello Cuero mediano"],
              [58,38,"Mosshide","Paño de lana y Brezospina"]
            ],
            note: "Recorre las marismas internas buscando Raíz de vida y pasa por la excavación y colinas orientales para Hierro.",
          },
        },
      },
      barrens: {
        name: "Los Baldíos", lvl: "10–25", continent: "Kalimdor", faction: "H",
        routes: {
          mining: {
            closed: true,
            loop: [[56,8],[44,12],[39,26],[44,42],[42,60],[41,82],[50,82],[54,64],[58,48],[60,30],[58,16],[56,8]],
            spots: [
              [56,8,"El Fangal (Norte)","Rocas de transición a Vallefresno con Cobre y Estaño"],
              [39,26,"Cordillera Oeste del Cruce","Ladera oeste camino a Sierra Espolón llena de Estaño"],
              [44,42,"Colinas Cuevas de los Lamentos","Vetas exteriores alrededor del cráter (mucho Estaño/Plata)"],
              [42,60,"Cordillera Campamento Taurajo","Montes al oeste de Taurajo (Hierro temprano y Estaño)"],
              [41,82,"Horado Rajacieno (Sur)","Riscos meridionales límite con Mil Agujas"],
              [60,30,"Colinas de Trinquete","Vetas al norte de Trinquete antes de volver al Cruce"]
            ],
            note: "Circuito norte-sur pegado a las dos cordilleras (oeste y sureste) para farmear Estaño, Plata y el primer Hierro 65→150.",
          },
          herbalism: {
            closed: true,
            loop: [[51,30],[54,20],[46,24],[45,38],[55,42],[50,56],[45,70],[49,48],[51,30]],
            spots: [
              [51,30,"El Cruce","Hub Horda con instructores y buzón"],
              [54,20,"Oasis Olvidado","Alta densidad de Mageroyal y Brezospina junto al agua"],
              [45,38,"Oasis Estancado / Lamentos","Alrededores del agua con Cardopinto y Hierba cardenal"],
              [55,42,"Oasis de Aguas Verdes","Brezospina constante alrededor de la charca"],
              [45,70,"Praderas del Sur","Sabana entre Taurajo y Rajacieno (Bruiseweed en riscos)"]
            ],
            note: "Conecta los tres grandes Oasis alrededor de El Cruce y baja por la sabana sur hasta Taurajo.",
          },
          skinning: {
            closed: true,
            loop: [[51,30],[45,26],[56,34],[54,48],[46,62],[44,46],[51,30]],
            spots: [
              [45,26,"Sabana Norte del Cruce","Zancudos y leones de sabana nv. 12–15"],
              [56,34,"Llanuras de Trinquete","Raptores de pico azul y hienas (Cuero ligero/mediano)"],
              [54,48,"Llanura Central","Kodos y lagartos del trueno nv. 16–20"],
              [46,62,"Praderas de Taurajo","Manadas de zancudos y lagartos nv. 18–22 (top Cuero mediano)"]
            ],
            note: "Los llanos al sur de El Cruce hacia Taurajo garantizan pieles continuas desde Desuello 50 hasta 150.",
          },
          fishing: {
            closed: false,
            loop: [[46,22],[46,38],[55,42],[63,37],[63,48]],
            spots: [
              [46,22,"Oasis Olvidado","Agua dulce sin mobs cerca de El Cruce"],
              [46,38,"Charca Cuevas de los Lamentos","Peces desviados exclusivos (¡Delicia de pez desviado!)"],
              [55,42,"Oasis de Aguas Verdes","Aguas calmadas para subir 75–150"],
              [63,37,"Muelle de Trinquete","Pesca de mar y restos flotantes junto a la ciudad goblin"]
            ],
            note: "En los Oasis del Cruce pescas Peces Desviados (muy rentables en cocina/AH); en Trinquete pasas al mar.",
          },
          cloth_drops: {
            closed: false,
            loop: [[43,25],[46,36],[61,54],[45,75],[41,87]],
            spots: [
              [43,25,"Campamentos Jabaespín Norte","Jabaespines Crines de Zarza (Lino + Lana temprana)"],
              [46,36,"Cuevas de los Lamentos (WC)","Mazmorra nv. 17–24; muchísima Lana y drops verdes"],
              [61,54,"Fuerte del Norte","Marinos y guardias de Kul Tiras nv. 14–19 (muy denso en Lana)"],
              [45,75,"Campamentos Jabaespín Sur","Jabaespines nv. 20–24 camino a Rajacieno"],
              [41,87,"Horado Rajacieno (RFK)","Mazmorra nv. 24+ (Paño de lana y Seda temprana)"]
            ],
            note: "Fuerte del Norte y los campamentos jabaespines de Taurajo sueltan Paño de lana muy rápido.",
          },
          disenchant: {
            closed: false,
            loop: [[51,30],[46,36],[61,54],[41,87]],
            spots: [
              [46,36,"Cuevas de los Lamentos (WC)","Verdes BoE y BoP nv. 17–22 -> Strange/Soul Dust"],
              [61,54,"Fuerte del Norte","Cofres y recompensas de misiones verdes"],
              [41,87,"Horado Rajacieno (RFK)","Verdes nv. 23–28 -> Soul Dust & Astral Essence"]
            ],
            note: "Cuevas de los Lamentos es el mejor primer salto Horda para desencantar verdes nv. 17–22.",
          },
          default: {
            closed: true,
            loop: [[51,30],[56,22],[61,38],[54,62],[44,76],[40,42],[51,30]],
            spots: [
              [51,30,"El Cruce","Centro neurálgico Horda"],
              [46,36,"Cuevas de los Lamentos","Pesca Desviado, Estaño y mazmorra"],
              [63,37,"Trinquete","Muelle y subasta neutral"],
              [45,59,"Campamento Taurajo","Cuero mediano y jabaespín"]
            ],
            note: "Conecta los tres Oasis alrededor del Cruce para hierbas/pesca y baja por el camino sur a Taurajo.",
          },
        },
      },
      stonetalon: {
        name: "Sierra Espolón", lvl: "15–27", continent: "Kalimdor", faction: "N",
        routes: {
          mining: {
            closed: true,
            loop: [[68,48],[75,58],[62,64],[48,58],[33,66],[36,48],[46,38],[56,48],[68,48]],
            spots: [
              [68,48,"Riscos Cortaviento","Mina goblin y riscos centrales: enorme densidad de Estaño y Hierro"],
              [75,58,"Excavación Ventura Este","Vetas de Estaño y Plata alrededor de la maquinaria"],
              [48,58,"Paso Roca del Sol","Laderas al este del Refugio Horda"],
              [33,66,"La Vega Carbonizada","Cráter suroeste rico en Hierro y Plata"],
              [46,38,"Riscos Lago Mirkfallon","Vetas de Estaño en las colinas norte del lago"]
            ],
            note: "Riscos Cortaviento y el valle interior hasta la Vega Carbonizada forman el mejor circuito de Estaño/Hierro 100–160 en Kalimdor.",
          },
          herbalism: {
            closed: false,
            loop: [[56,74],[47,60],[34,66],[44,44],[48,40],[42,26],[36,14]],
            spots: [
              [56,74,"Camino del Sur","Brezospina y Mageroyal al subir desde Los Baldíos"],
              [47,60,"Refugio Roca del Sol","Hub Horda y punto de descanso"],
              [34,66,"La Vega Carbonizada","Hierba cardenal y Acero vivo en las ruinas"],
              [48,40,"Lago Mirkfallon","Raíz de vida y Hierba cardenal en la ribera"],
              [36,14,"Cima del Espolón","Borde norte con hierbas nv. 22–27"]
            ],
            note: "Camino lineal desde la entrada sur pasando por Roca del Sol y Lago Mirkfallon hasta la Cima del Espolón.",
          },
          fishing: {
            closed: false,
            loop: [[48,40],[64,43],[68,51]],
            spots: [
              [48,40,"Lago Mirkfallon","El lago central más tranquilo para pescar 100–175"],
              [64,43,"Lago Cortaviento","Orilla noroeste de los riscos"],
              [68,51,"Río Cortaviento","Recodo al sur de la mina goblin"]
            ],
            note: "Lago Mirkfallon es el punto más limpio y sin mobs agresivos en toda Sierra Espolón.",
          },
          cloth_drops: {
            closed: false,
            loop: [[68,48],[58,64],[34,64],[36,16]],
            spots: [
              [68,48,"Riscos Cortaviento","Operarios Ventura nv. 19–23 (Paño de lana continuo)"],
              [58,64,"Campamento Goblins","Ingenieros y trabajadores Ventura"],
              [34,64,"Arpías Vega Carbonizada","Arpías de los taludes (sueltan Lana + Plumas)"],
              [36,16,"Cima del Espolón","Sectarios y arpías del norte"]
            ],
            note: "Los goblins de Ventura en Riscos Cortaviento sueltan Paño de lana y oro en buena cantidad.",
          },
          default: {
            closed: true,
            loop: [[68,48],[60,64],[47,60],[33,66],[48,40],[68,48]],
            spots: [
              [68,48,"Riscos Cortaviento","Estaño, Hierro y Ventura"],
              [48,40,"Lago Mirkfallon","Pesca y Hierba cardenal"],
              [33,66,"Vega Carbonizada","Hierro y arpías"],
              [47,60,"Roca del Sol","Hub Horda"]
            ],
            note: "Conecta Cortaviento, el Lago Mirkfallon y la Vega Carbonizada siguiendo las carreteras interiores.",
          },
        },
      },
      hillsbrad: {
        name: "Laderas de Trabalomas", lvl: "20–30", continent: "Reinos del Este", faction: "N",
        routes: {
          mining: {
            closed: true,
            loop: [[26,56],[34,46],[45,30],[56,22],[72,26],[80,44],[70,74],[58,62],[40,56],[26,56]],
            spots: [
              [26,56,"Mina Azur","Mina al suroeste repleta de Estaño y primeros Hierros"],
              [45,30,"Cueva de los Yetis (Norte)","Vetas de Hierro, Oro y Plata dentro y fuera de la cueva"],
              [72,26,"Riscos Noreste Molino Tarren","Ladera norte rumbo a Tierras del Interior (Hierro)"],
              [80,44,"Acantilados de Durnholde","Crestas orientales con Plata y Hierro"],
              [70,74,"Dun Garok","Fortaleza enana al sureste (Hierro y Estaño)"]
            ],
            note: "Cueva de los Yetis + Mina Azur + colinas de Durnholde conforman el circuito perfecto de Hierro 125→180.",
          },
          herbalism: {
            closed: true,
            loop: [[62,20],[68,36],[78,44],[64,58],[48,46],[34,36],[48,30],[62,20]],
            spots: [
              [62,20,"Molino Tarren","Base Horda con instructores"],
              [68,36,"Ribera del Río Este","Raíz de vida y Hierba cardenal junto al río"],
              [78,44,"Llanuras de Durnholde","Sangrerregia temprana y Acero vivo"],
              [64,58,"Praderas del Sur","Brezospina y Mageroyal cerca de Costasur"],
              [34,36,"Campos de Trabalomas","Praderas abiertas ricas en hierbas 100–175"]
            ],
            note: "Sigue ambas riberas del río entre Molino Tarren y Costasur recogiendo Raíz de vida y Sangrerregia.",
          },
          skinning: {
            closed: true,
            loop: [[45,30],[34,32],[54,36],[66,52],[50,48],[45,30]],
            spots: [
              [45,30,"Cueva de los Yetis","El punto #1 de Classic para Desuello 125–175 (Cuero mediano/pesado)"],
              [34,32,"Bosque Oeste Yeti","Osos grises y leones de montaña"],
              [54,36,"Colinas Centrales","Leones ancianos nv. 24–27"],
              [66,52,"Pradera Este","Arañas gigantes y osos sur de Durnholde"]
            ],
            note: "La cueva de los Yetis al oeste de Molino Tarren tiene respawn rapidísimo y cero desplazamientos.",
          },
          fishing: {
            closed: false,
            loop: [[64,28],[59,46],[55,54],[50,61],[34,64]],
            spots: [
              [64,28,"Río de Molino Tarren","Peces de agua dulce junto al puente"],
              [55,54,"Desembocadura del Río","Transición de agua dulce a mar"],
              [50,61,"Muelle de Costasur","Cardúmenes costeros y Alga estranguladora"],
              [34,64,"Costa Oeste","Playa tranquila frente a Mina Azur"]
            ],
            note: "Desde el puente de Molino Tarren bajando por el río hasta Costasur tienes bancos continuos 110–185.",
          },
          cloth_drops: {
            closed: false,
            loop: [[34,38],[26,56],[76,38],[64,62],[70,74]],
            spots: [
              [34,38,"Campos de Trabalomas","Campesinos y soldados humanos nv. 22–26 (Horda: Lana + Seda)"],
              [26,56,"Mina Azur","Mineros humanos (Horda) en el túnel"],
              [76,38,"Castillo de Durnholde","Sindicato nv. 22–28 (Neutral: Paño de lana y Seda temprana)"],
              [64,62,"Granja del Sindicato","Bandidos del Sindicato en campo abierto"],
              [70,74,"Dun Garok","Enanos de Montaña nv. 27–30 (mucha Seda)"]
            ],
            note: "Castillo de Durnholde es el farm ideal de Paño de lana y primeros stacks de Seda para ambas facciones.",
          },
          disenchant: {
            closed: false,
            loop: [[45,30],[76,38],[70,74]],
            spots: [
              [45,30,"Yetis / Alto de Alterac","Drops verdes nv. 23–29"],
              [76,38,"Durnholde","Cofres y élites humanos con equipo verde frecuente"],
              [70,74,"Dun Garok","Cofres enanos -> Soul Dust y Vision Dust temprano"]
            ],
            note: "Limpia cofres y humanoides de Durnholde o Dun Garok para verdes nv. 25–30.",
          },
          default: {
            closed: true,
            loop: [[62,20],[45,30],[26,56],[50,58],[76,38],[62,20]],
            spots: [
              [45,30,"Cueva Yetis","Top Desuello y Hierro"],
              [26,56,"Mina Azur","Estaño/Hierro"],
              [76,38,"Castillo Durnholde","Lana y Seda"],
              [50,61,"Muelle Costasur","Pesca Alianza"]
            ],
            note: "Yetis al norte de Molino Tarren para Desuello/Hierro; Durnholde y Campos para Lana y Seda temprana.",
          },
        },
      },
      arathi: {
        name: "Tierras Altas de Arathi", lvl: "30–40", continent: "Reinos del Este", faction: "N",
        routes: {
          mining: {
            closed: true,
            loop: [[80,38],[72,26],[54,28],[32,28],[24,44],[26,62],[42,74],[66,68],[76,52],[80,38]],
            spots: [
              [80,38,"Garganta Drywhisker (Cueva)","El punto más denso 150–210: Hierro, Oro y Mitril en cueva kóbold"],
              [72,26,"Riscos de Sentencia","Taludes tras la base Horda ricos en Hierro/Mitril"],
              [54,28,"Crestas Norte","Rocas en el borde norte de la zona"],
              [32,28,"Colinas Mansión Northfold","Paredes frente a la Muralla de Thoradin"],
              [26,62,"Riscos de Stromgarde","Acantilados al sur del castillo"],
              [66,68,"Montañas Secacorteza","Vetas de Hierro y Mitril alrededor del poblado trol"]
            ],
            note: "La cueva de Garganta Drywhisker al noreste más todo el anillo montañoso da Hierro, Oro y Mitril constante de 125 a 205.",
          },
          herbalism: {
            closed: true,
            loop: [[45,45],[36,34],[56,34],[72,44],[64,62],[44,64],[28,50],[45,45]],
            spots: [
              [45,45,"Refugio de la Zaga","Centro neutral/Alianza del mapa"],
              [36,34,"Praderas Noroeste","Sangrerregia y Acero vivo abundantes"],
              [72,44,"Llanuras de Sentencia","Mosto de oro temprano y Sangrerregia"],
              [64,62,"Granja Go'Shek","Campos verdes llenos de Fadeleaf/Khadgar"],
              [28,50,"Lagos del Oeste","Raíz de vida junto a los estanques"]
            ],
            note: "Circuito amplio por el valle central cubriendo Sangrerregia, Raíz de vida y Mosto de oro.",
          },
          skinning: {
            closed: true,
            loop: [[36,40],[54,48],[64,58],[46,66],[36,40]],
            spots: [
              [36,40,"Raptores Noroeste","Raptores Highlands nv. 31–34 (Cuero pesado constante)"],
              [54,48,"Raptores Centrales","Grupos sueltos en el centro del mapa"],
              [64,58,"Bestias de Go'Shek","Raptores y arañas nv. 34–37"],
              [46,66,"Raptores del Sur","Caza continua hacia el puente de Thandol"]
            ],
            note: "Los raptores del centro-oeste dan Cuero pesado y pieles de calidad sin interrupción.",
          },
          cloth_drops: {
            closed: false,
            loop: [[32,28],[26,62],[32,78],[62,56],[68,66]],
            spots: [
              [32,28,"Mansión Northfold","Sindicato nv. 30–33 (Seda pura)"],
              [26,62,"Castillo de Stromgarde","Humanos Sindicato y Ogros nv. 33–39 (Paño de seda masivo)"],
              [32,78,"Cala de Faldir","Piratas Velasangre escondidos en la cala sur"],
              [62,56,"Granja Go'Shek","Campesinos y soldados (según facción)"],
              [68,66,"Poblado Secacorteza","Trols nv. 34–38 (Seda y primeros Paños mágicos)"]
            ],
            note: "El Castillo de Stromgarde es una fábrica clásica de Paño de seda y cofres para 32–39.",
          },
          disenchant: {
            closed: false,
            loop: [[32,28],[26,62],[68,66]],
            spots: [
              [32,28,"Mansión Northfold","Cofres del Sindicato"],
              [26,62,"Castillo de Stromgarde","Élite y cofres con equipo verde nv. 32–38 -> Vision Dust"],
              [68,66,"Secacorteza","Trols y cofres de cueva"]
            ],
            note: "Las partes internas de Stromgarde y las cuevas del este sueltan verdes nv. 32–38 ideales para Vision Dust.",
          },
          default: {
            closed: true,
            loop: [[80,38],[54,28],[32,28],[26,62],[68,66],[80,38]],
            spots: [
              [80,38,"Garganta Drywhisker","Top Mitril/Hierro"],
              [26,62,"Stromgarde","Top Paño de seda"],
              [68,66,"Secacorteza","Trols y Mitril"],
              [45,45,"Refugio de la Zaga","Centro del mapa"]
            ],
            note: "Prioriza Garganta Drywhisker para Minería 125–185 y Stromgarde para Seda en el oeste.",
          },
        },
      },
      ashenvale: {
        name: "Vallefresno", lvl: "18–30", continent: "Kalimdor", faction: "N",
        routes: {
          mining: {
            closed: true,
            loop: [[26,38],[36,42],[50,42],[64,44],[80,44],[88,58],[76,72],[54,72],[34,68],[22,54],[26,38]],
            spots: [
              [26,38,"Atalaya de Maestra","Colinas norte con Estaño y Plata frecuente"],
              [50,42,"Riscos Norte Astranaar","Paredes rocosas del centro del bosque"],
              [80,44,"Satyrnaar","Montes orientales con vetas de Hierro temprano"],
              [88,58,"Aserradero Grito de Guerra","Barranco este (Hierro y Estaño)"],
              [54,72,"Lago Mystral","Riscos al sur cerca de la frontera con Los Baldíos"],
              [22,54,"Laderas Oeste","Acantilados al sur de la Ensenada de Zoram"]
            ],
            note: "Anillo horizontal cruzando las laderas norte hacia Satyrnaar/Aserradero y volviendo por el sur de Astranaar.",
          },
          skinning: {
            closed: true,
            loop: [[28,46],[44,56],[64,62],[82,60],[68,46],[44,44],[28,46]],
            spots: [
              [28,46,"Bosques Oeste Astranaar","Osos pardos y lobos del bosque nv. 20–23"],
              [44,56,"Claros del Lago Mystral","Osos ancianos y ciervos"],
              [64,62,"Puesto del Hachazo Sur","Lobos y osos nv. 24–27 (Cuero mediano/pesado)"],
              [82,60,"Selva Grito de Guerra","Lobos y bestias orientales nv. 26–29"]
            ],
            note: "Ruta cómoda entre Astranaar y Puesto del Hachazo aprovechando osos y lobos densos.",
          },
          disenchant: {
            closed: false,
            loop: [[14,24],[26,38],[49,69],[61,50],[80,48],[88,58]],
            spots: [
              [14,24,"Cavernas de Brazanegra (BFD)","Mazmorra nv. 22–28 cargada de equipo verde -> Soul Dust"],
              [26,38,"Atalaya de Maestra","Misiones y cofres de campamento"],
              [80,48,"Satyrnaar","Sátiros con cofres y drops frecuentes de armas verdes"]
            ],
            note: "Cavernas de Brazanegra (noroeste) + campamentos de Sátiros dan piezas verdes nv. 22–29 constantes.",
          },
          default: {
            closed: true,
            loop: [[26,38],[49,44],[78,46],[86,62],[52,72],[26,56],[26,38]],
            spots: [
              [14,24,"Ensenada de Zoram","BFD y Naga"],
              [36,50,"Astranaar","Hub Alianza central"],
              [73,65,"Puesto del Hachazo","Hub Horda"],
              [80,48,"Satyrnaar","Hierro y Wild Steelbloom"]
            ],
            note: "Ruta horizontal de oeste a este por los claros norte y sur buscando Acero/Hierro y Bestias.",
          },
        },
      },
      thousand_needles: {
        name: "Las Mil Agujas", lvl: "25–35", continent: "Kalimdor", faction: "H",
        routes: {
          mining: {
            closed: true,
            loop: [[16,24],[28,32],[42,36],[56,48],[70,56],[82,62],[85,78],[74,86],[68,72],[58,56],[45,50],[30,44],[16,36],[16,24]],
            spots: [
              [16,24,"Entrada Noroeste","Paredes occidentales camino desde Feralas"],
              [42,36,"Risco Splithoof (Cueva)","Interior de la cueva en las agujas con Hierro y Plata"],
              [56,48,"Cañón Este de Viento Libre","Acantilados al pie de las mesas"],
              [82,62,"Borde Noreste de las Salinas","Riscos que rodean el Desierto de Sal (Hierro/Mitril temprano)"],
              [74,86,"Acantilado Sur de las Salinas","Cueva silítida y pared sur con vetas constantes"],
              [45,50,"Poblado Viento Libre","Hub Horda elevado sobre el cañón"]
            ],
            note: "Baja por las paredes del cañón hasta rodear todo el borde rocoso del Desierto de Sal; evita caer por el centro.",
          },
          skinning: {
            closed: true,
            loop: [[72,62],[80,60],[86,74],[78,86],[70,76],[78,72],[72,62]],
            spots: [
              [72,62,"Entrada Salinas Espejismo","Escórpidos y basiliscos de paso rápido"],
              [80,60,"Llanura Noreste Salina","Basiliscos cristalinos y buitres (Cuero pesado)"],
              [86,74,"Sector Sureste","Tortugas de salina nv. 31–34 (alto drop de Cuero pesado)"],
              [70,76,"Borde Suroeste","Basiliscos y tortugas alrededor de la charca"],
              [78,72,"Circuito del Espejismo","Vendedor de reparaciones en el centro de la pista"]
            ],
            note: "Las Salinas del Espejismo son la zona llana más eficiente para Cuero pesado entre Desuello 150 y 205.",
          },
          cloth_drops: {
            closed: false,
            loop: [[14,36],[32,38],[46,42],[64,58]],
            spots: [
              [14,36,"Cumbre Alta","Taurens Tótem Siniestro nv. 25–28 (Lana + Seda)"],
              [32,38,"Cima Nube Oscura","Campamento denso sobre la meseta"],
              [46,42,"Campamento Galak","Centauros y arcanistas nv. 26–30"],
              [64,58,"Paso Centauro Este","Centauros camino a las Salinas"]
            ],
            note: "Las mesas de Tótem Siniestro (Cumbre Alta / Nube Oscura) sueltan Paño de lana y Seda continua.",
          },
          default: {
            closed: true,
            loop: [[16,34],[42,36],[68,56],[82,72],[72,84],[56,56],[30,44],[16,34]],
            spots: [
              [42,36,"Risco Splithoof","Minería Hierro y Plata"],
              [45,50,"Poblado Viento Libre","Hub Horda"],
              [78,72,"Circuito Espejismo","Top Desuello en Salinas"]
            ],
            note: "Paredes del cañón para Hierro/Estaño y el Desierto de Sal para Cuero pesado en tortugas/basiliscos.",
          },
        },
      },
      stv: {
        name: "Vega de Tuercespina", lvl: "30–45", continent: "Reinos del Este", faction: "N",
        routes: {
          mining: {
            closed: true,
            loop: [[38,14],[46,18],[49,30],[44,44],[42,58],[35,70],[28,58],[29,44],[33,28],[38,14]],
            spots: [
              [38,14,"Norte Lago Nazferiti","Colinas boscosas con Hierro y primeros Mitril"],
              [46,18,"Campamento Kurzen","Riscos orientales detrás de los humanos (Hierro/Oro)"],
              [49,30,"Túmulo Ogro Mosh'Ogg","Cueva ogro y paredes del este (gran foco de Mitril)"],
              [44,44,"Mina de Crystalvein","Mina llena de Hierro, Oro y Mitril nv. 175–225"],
              [35,70,"Colinas Norte Bahía","Acantilados entre Gurubashi y Bahía del Botín"],
              [33,28,"Ladera Grom'gol","Retorno junto a Grom'gol por la selva occidental"]
            ],
            note: "Se mantiene estrictamente en la franja jugable (x=28..50) sin cruzar las montañas de Zul'Gurub ni el mar.",
          },
          herbalism: {
            closed: true,
            loop: [[35,14],[41,20],[44,34],[42,48],[34,62],[28,50],[30,32],[35,14]],
            spots: [
              [35,14,"Selva de Nesingwary","Sangrerregia y Espina de oro"],
              [41,20,"Orillas Lago Nazferiti","Raíz de vida constante alrededor del lago"],
              [44,34,"Jungla Central","Pálida (Fadeleaf) al pie de los grandes árboles"],
              [42,48,"Ruinas Gurubashi Este","Mosto de oro y Khadgar's Whisker"],
              [28,50,"Costa Oeste Selva","Alga estranguladora en el agua y Pálida en la espesura"]
            ],
            note: "La jungla central entre Nazferiti y Gurubashi tiene las mayores densidades de Khadgar, Fadeleaf y Mosto de oro.",
          },
          skinning: {
            closed: true,
            loop: [[35,11],[28,13],[28,23],[37,24],[42,16],[35,11]],
            spots: [
              [35,11,"Campamento Nesingwary","Hub de misiones de caza y reparación"],
              [28,13,"Panteras del Noroeste","Panteras jóvenes nv. 30–33 (Cuero pesado constante)"],
              [28,23,"Tigres al Norte de Grom'gol","Tigres rayados nv. 31–34 sin competencia"],
              [37,24,"Raptores de la Jungla","Raptores nv. 33–36 junto al río"],
              [42,16,"Selva Noreste","Panteras y tigres ancianos nv. 34–38"]
            ],
            note: "Bucle compacto alrededor de Nesingwary: panteras, tigres y raptores con cero tiempos muertos (150→225).",
          },
          fishing: {
            closed: false,
            loop: [[40,19],[28,28],[24,46],[27,75],[35,81]],
            spots: [
              [40,19,"Lago Nazferiti","Agua dulce tranquila en el centro-norte"],
              [28,28,"Costa de Grom'gol","Playas y restos flotantes junto a la base Horda"],
              [24,46,"Costa Oeste Gurubashi","Bancos de Pargo, Alga y Baúles Sellados"],
              [27,75,"Muelle Bahía del Botín","Cajas flotantes y peces de agua salada 200+"],
              [35,81,"Costa Sur / Isla Jaguero","Playa final de bancos ricos en la bahía"]
            ],
            note: "La costa oeste de Tuercespina desde Grom'gol a Bahía del Botín es el mejor lugar de 175–240 para Restos Flotantes.",
          },
          cloth_drops: {
            closed: false,
            loop: [[44,14],[37,28],[48,30],[38,54],[32,79]],
            spots: [
              [44,14,"Campamento Kurzen","Soldados humanos nv. 31–35 (Seda masiva)"],
              [37,28,"Ruinas Bal'lal","Trols de agua dulce nv. 33–36"],
              [48,30,"Túmulo Ogro Mosh'Ogg","Ogros nv. 37–41 (Seda + Paño mágico)"],
              [38,54,"Ruinas Ziata'jai","Trols del sur nv. 39–43 (Paño de tejido mágico)"],
              [32,79,"Piratas Velasangre","Campamentos del sur junto a Bahía del Botín (muy rentable)"]
            ],
            note: "Kurzen y los Piratas Velasangre del sur combinan Seda con Mageweave temprano e ítems verdes.",
          },
          disenchant: {
            closed: false,
            loop: [[44,14],[48,30],[38,54],[32,79]],
            spots: [
              [44,14,"Expedición Kurzen","Cofres en las cuevas -> Vision Dust"],
              [48,30,"Mosh'Ogg","Cofres ogros nv. 38+"],
              [32,79,"Barcos Velasangre","Cofres en los barcos piratas (equipo verde ilvl 40+)"]
            ],
            note: "Saquea los cofres en barcos piratas de Bahía del Botín y Mosh'Ogg o haz Monasterio Escarlata.",
          },
          default: {
            closed: true,
            loop: [[35,12],[44,18],[46,32],[42,50],[34,70],[27,50],[31,26],[35,12]],
            spots: [
              [35,11,"Campamento Nesingwary","Top Desuello 150–225"],
              [44,44,"Mina Crystalvein","Mitril y Hierro"],
              [30,48,"Arena Gurubashi","PvP y ruinas"],
              [27,75,"Bahía del Botín","Pesca, subasta neutral y barco"]
            ],
            note: "Todo el circuito transcurre por la selva centro-occidental de norte a sur sin tocar el mar ni Zul'Gurub.",
          },
        },
      },
      desolace: {
        name: "Desolace", lvl: "30–40", continent: "Kalimdor", faction: "N",
        routes: {
          mining: {
            closed: true,
            loop: [[66,12],[76,22],[76,46],[74,70],[56,80],[38,76],[36,54],[42,32],[54,18],[66,12]],
            spots: [
              [66,12,"Punta de Nijel","Colinas del norte junto a la base Alianza"],
              [76,22,"Sargeron","Paredes orientales alrededor de las ruinas sátiro"],
              [76,46,"Cordillera Este","Taludes desiertos con mucho Hierro y Mitril"],
              [74,70,"Aldea Magram","Acantilados al este de los centauros"],
              [56,80,"Aquelarre Mannoroc","Bordes rocosos al sur hacia Feralas"],
              [38,76,"Barranco Suroeste","Riscos cerca de la costa de Cazasombras"]
            ],
            note: "Anillo exterior completo bordeando los riscos de Hierro y Mitril con poca competencia.",
          },
          fishing: {
            closed: false,
            loop: [[32,20],[28,36],[24,58],[23,69],[26,80]],
            spots: [
              [32,20,"Costa Noroeste","Islotes y playas norte para pesca tranquila"],
              [28,36,"Arrecife Oeste","Cardúmenes costeros y restos"],
              [24,58,"Playa Valle de las Lanzas","Nagas y abundantes bancos de peces"],
              [23,69,"Aldea Cazasombras","¡Nasas de marisco sumergidas bajo el agua para Pesca/Cocina!"],
              [26,80,"Costa Sur","Playa final hacia los límites del sur"]
            ],
            note: "La costa de Cazasombras tiene jaulas de mariscos bajo el agua muy rentables además de bancos de peces 200+.",
          },
          cloth_drops: {
            closed: false,
            loop: [[55,28],[76,22],[72,72],[54,78],[34,56]],
            spots: [
              [55,28,"Fortaleza Hacha de Trueno","Cultistas Filo Ardiente nv. 31–34 (Seda constante)"],
              [76,22,"Sargeron","Sátiros nv. 32–36 (Paño de seda + Hierbas demoníacas)"],
              [72,72,"Centauros Magram","Seda y oro en campamentos del sureste"],
              [54,78,"Aquelarre Mannoroc","Sectarios y demonios nv. 35–39 (Seda y Mageweave)"]
            ],
            note: "Sargeron y el Aquelarre Mannoroc dan Seda rápida y primeros drops de Tejido mágico.",
          },
          default: {
            closed: true,
            loop: [[66,12],[76,34],[74,72],[52,78],[26,68],[36,36],[66,12]],
            spots: [
              [66,12,"Punta de Nijel","Hub Alianza"],
              [76,22,"Sargeron","Seda y Mitril"],
              [51,58,"Cementerio de Kodos","Centro del mapa"],
              [23,69,"Aldea Cazasombras","Hub Horda y pesca de marisco"]
            ],
            note: "Cordillera oriental para Hierro/Mitril y costa suroeste para pesca y nasas en Cazasombras.",
          },
        },
      },
      swamp_sorrows: {
        name: "Pantano de las Penas", lvl: "35–45", continent: "Reinos del Este", faction: "N",
        routes: {
          herbalism: {
            closed: true,
            loop: [[47,54],[34,44],[44,32],[62,24],[78,24],[84,48],[78,72],[60,64],[47,54]],
            spots: [
              [47,54,"Rocal","Base Horda central del pantano"],
              [34,44,"Charcas del Oeste","Mosto de oro y Espina de oro"],
              [62,24,"Retiro Fangoso","Alta densidad de Pálida (Blindweed) alrededor de los islotes"],
              [78,24,"Marisma Noreste","Loto cárdeno ocasional junto a Blindweed"],
              [84,48,"Pantano Oriental","Borde entre los islotes y la playa con Blindweed abundante"],
              [60,64,"Orilla Sur Lago Lágrimas","Rodea el lago evitando caer hondo al templo"]
            ],
            note: "La zona #1 del juego para Blindweed (Pálida) y Khadgar's Whisker de 185 a 245.",
          },
          fishing: {
            closed: false,
            loop: [[69,48],[70,60],[89,26],[91,50],[86,78]],
            spots: [
              [69,48,"Lago Lágrimas Norte","Aguas del templo, seguro en las orillas"],
              [70,60,"Lago Lágrimas Sur","Orilla tranquila para subir hasta 225"],
              [89,26,"Costa Bruma Norte","Playa larga con bancos de peces costeros"],
              [91,50,"Costa Bruma Centro","Restos flotantes y Anguilas Escamapétrea de noche"],
              [86,78,"Costa Bruma Sur","Tramo final hacia Tierras Devastadas"]
            ],
            note: "Costa Bruma al este (de norte a sur) rinde bancos marinos 200–250 y cajas de suministros.",
          },
          default: {
            closed: true,
            loop: [[47,54],[36,42],[64,24],[84,44],[78,74],[56,64],[47,54]],
            spots: [
              [47,54,"Rocal","Hub Horda"],
              [64,24,"Retiro Fangoso","Blindweed y Pálida"],
              [90,48,"Costa Bruma","Pesca marina"],
              [69,54,"Templo Atal'Hakkar","Lago central"]
            ],
            note: "Rodea los islotes centrales para Blindweed y baja a la playa oriental para pesca.",
          },
        },
      },
      badlands: {
        name: "Tierras Inhóspitas", lvl: "35–45", continent: "Reinos del Este", faction: "N",
        routes: {
          mining: {
            closed: true,
            loop: [[10,46],[24,36],[40,28],[44,14],[62,22],[78,36],[80,56],[66,70],[48,70],[26,74],[12,82],[12,62],[10,46]],
            spots: [
              [10,46,"Kargath","Puesto avanzado Horda al oeste"],
              [40,28,"Fortaleza de Angor","Taludes y murallas norte con Hierro y Mitril abundante"],
              [44,14,"Entrada de Uldaman","Cañón norte hacia Uldaman lleno de vetas"],
              [62,22,"Colinas Noreste","Crestas de roca con Mitril, Oro y Veraplata"],
              [80,56,"Barranco Lethlor","Paredes orientales (zona de dragones élite, cuidado al bordear)"],
              [48,70,"Fin de Agmond","Excavación sur repleta de Mitril y Hierro"],
              [12,82,"Gruta Botapolvo","Cueva ogro al suroeste con nodos de Mitril de altísimo respawn"]
            ],
            note: "El circuito perimetral más famoso de Classic para Minería 175→245: bordea el borde exterior completo en sentido horario.",
          },
          disenchant: {
            closed: false,
            loop: [[44,14],[42,30],[52,34],[78,56],[12,82]],
            spots: [
              [44,14,"Uldaman","Mazmorra nv. 38–46 -> Vision Dust, Mystic Essence y Small Radiant Shard"],
              [42,30,"Fortaleza de Angor","Enanos Hierro Negro con cofres"],
              [52,34,"Excavación Hammertoe","Humanoides y cofres de fácil acceso"],
              [12,82,"Gruta Botapolvo","Ogros y cofres con objetos verdes frecuentes"]
            ],
            note: "Uldaman al norte es clave para Vision Dust y fragmentos radiantes; fuera tienes Uldaman exterior y Botapolvo.",
          },
          default: {
            closed: true,
            loop: [[10,46],[42,26],[44,14],[78,42],[76,62],[48,70],[12,82],[10,46]],
            spots: [
              [10,46,"Kargath","Hub Horda"],
              [44,14,"Uldaman","Mazmorra y vetas norte"],
              [80,56,"Barranco Lethlor","Mitril y Veraplata"],
              [48,70,"Fin de Agmond","Mitril abundante"]
            ],
            note: "El anillo exterior completo es la ruta estándar para subir Minería 175→245.",
          },
        },
      },
      feralas: {
        name: "Feralas", lvl: "40–50", continent: "Kalimdor", faction: "N",
        routes: {
          mining: {
            closed: true,
            loop: [[48,26],[54,36],[68,38],[84,44],[74,64],[58,70],[48,54],[46,38],[48,26]],
            spots: [
              [48,26,"Los Dos Colosos","Laderas noroeste ricas en Mitril y Veraplata"],
              [68,38,"Cordillera Norte Mojache","Montes boscosos con Mitril constante"],
              [84,44,"Bajas Tierras Salvajes","Pared oriental del mapa en el paso hacia Mil Agujas"],
              [74,64,"Cuevas de Yetis Este","Cueva de yetis cerca de Mojache (Mitril + Torio pequeño)"],
              [58,70,"Altas Tierras Salvajes","Crestas al sur con vetas poco disputadas"],
              [48,54,"Cuevas de Yetis Oeste","Fuerte concentración de Mitril en la colina de yetis"]
            ],
            note: "El circuito de las montañas del continente (sin cruzar a la isla de Plumaluna) rinde mucho Mitril y Veraplata.",
          },
          herbalism: {
            closed: true,
            loop: [[46,24],[56,34],[68,40],[76,56],[60,64],[48,50],[46,24]],
            spots: [
              [46,24,"Selva Dos Colosos","Mosto de oro y Khadgar constante"],
              [56,34,"Claridad del Norte","Solea temprana entre árboles altos"],
              [68,40,"Bosque de Mojache","Gromsblood al pie de árboles y ruinas"],
              [76,56,"Río Verdantis Sur","Raíz de vida y Blindweed junto al río"],
              [60,64,"Altas Tierras Salvajes","Alta densidad de Sangre de Grom y Loto cárdeno"]
            ],
            note: "La jungla alrededor de Mojache y las riberas del Verdantis rinden 205–265 casi sin competencia.",
          },
          skinning: {
            closed: true,
            loop: [[52,54],[60,64],[74,58],[84,46],[58,34],[52,54]],
            spots: [
              [52,54,"Cueva de Yetis Oeste","El mejor spot 200–255 para Cuero grueso (respawn veloz)"],
              [60,64,"Altas Tierras Salvajes","Lobos, osos y hipogrifos nv. 44–48"],
              [74,58,"Yetis y Gorilas Mojache","Caza continua al sur del puesto Horda"],
              [84,46,"Bajas Tierras Salvajes","Hipogrifos y bestias orientales"]
            ],
            note: "Cueva de Yetis al oeste de La Masacre permite farmear stacks de Cuero grueso sin parar.",
          },
          fishing: {
            closed: false,
            loop: [[33,44],[44,44],[62,51],[75,46]],
            spots: [
              [33,44,"Muelle Bastión Plumaluna","Pesca marina Alianza 225+ con bancos costeros"],
              [44,44,"Costa Continental","Orilla frente a Plumaluna, muy rica en Anguilas de noche"],
              [62,51,"Río Verdantis","Salmón solscama y peces de río dulce"],
              [75,46,"Lago de Campamento Mojache","Pesca Horda cómoda junto al puesto de vuelo"]
            ],
            note: "Anguilas Escamapétrea en las playas de Plumaluna/Costa y Salmón Solscama en el Río Verdantis.",
          },
          cloth_drops: {
            closed: false,
            loop: [[59,44],[58,68],[74,40],[44,18]],
            spots: [
              [59,44,"La Masacre (Dire Maul)","Entrada y alas exteriores para Mageweave/Runecloth"],
              [58,68,"Campamentos Gordunni","Ogros nv. 42–47 (sueltan Tejido mágico muy rápido)"],
              [74,40,"Gnolls Pata de Madera","Humanoides fáciles al norte de Mojache"],
              [44,18,"Ruinas Ravenwind","Arpías nv. 45–49 en la costa norte"]
            ],
            note: "Ogros Gordunni al sur de La Masacre y Gnolls al norte de Mojache son top para Paño de tejido mágico.",
          },
          disenchant: {
            closed: false,
            loop: [[59,44],[58,68],[74,40]],
            spots: [
              [59,44,"La Masacre (DM)","Drops verdes y azules ilvl 50+ (Dream/Illusion Dust)"],
              [58,68,"Campamentos Gordunni","Cofres ogros con objetos verdes ilvl 42–48 -> Dream Dust"],
              [74,40,"Gnolls Pata de Madera","Campamentos densos con drops verdes fáciles"]
            ],
            note: "Los ogros Gordunni al sur sueltan piezas verdes nv. 43–48 ideales para Dream Dust.",
          },
          default: {
            closed: true,
            loop: [[48,26],[66,38],[82,46],[62,68],[48,54],[48,26]],
            spots: [
              [31,44,"Bastión Plumaluna","Hub Alianza y pesca marina"],
              [75,44,"Campamento Mojache","Hub Horda"],
              [52,54,"Cuevas Yetis","Top Cuero grueso y Mitril"],
              [59,44,"La Masacre","Mageweave y Runecloth"]
            ],
            note: "Yetis para Cuero grueso + Mitril; selva central entre Dos Colosos y Mojache para Solea y Gromsblood.",
          },
        },
      },
      tanaris: {
        name: "Tanaris", lvl: "40–50", continent: "Kalimdor", faction: "N",
        routes: {
          mining: {
            closed: true,
            loop: [[52,28],[38,18],[32,36],[30,58],[38,76],[56,74],[64,52],[63,34],[52,28]],
            spots: [
              [52,28,"Gadgetzan","Base neutral con subasta y reparaciones"],
              [38,18,"Riscos de Zul'Farrak","Colinas alrededor del templo (Mitril abundante)"],
              [32,36,"Cordillera Occidental","Pared oeste frente a Un'Goro llena de Mitril/Veraplata"],
              [30,58,"Acantilados Suroeste","Rocas junto a los nidos silítidos"],
              [38,76,"Laderas de Uldum","Extremo sur (Mitril y Torio temprano)"],
              [64,52,"Cavernas del Tiempo","Taludes de roca antes de volver al norte"]
            ],
            note: "Rodea todo el perímetro montañoso del desierto (evita el centro vacío salvo por escarabajos) para farmear Mitril y Veraplata.",
          },
          herbalism: {
            closed: true,
            loop: [[52,28],[44,36],[38,54],[46,68],[58,56],[58,36],[52,28]],
            spots: [
              [52,28,"Gadgetzan","Punto de partida neutral"],
              [44,36,"Arenas Abisales Norte","Pálida de fuego / Flor de fuego en el desierto"],
              [38,54,"Complejo Dunemaul","Loto cárdeno y Sangrerregia entre ruinas"],
              [46,68,"Dunas del Sur","Flor de fuego alrededor de pilares de piedra"],
              [58,56,"Dunas Este","Esporádicas hierbas del desierto hacia la costa"]
            ],
            note: "Tanaris es ideal principalmente para Flor de fuego (Firebloom) repartida por las dunas y bordes rocosos.",
          },
          skinning: {
            closed: true,
            loop: [[52,32],[42,42],[44,58],[56,60],[60,42],[52,32]],
            spots: [
              [52,32,"Hienas Norte Gadgetzan","Hienas y escórpidos nv. 40–43 fuera de la ciudad"],
              [42,42,"Llanuras de Rocs","Rocs del desierto y hienas nv. 42–45 (Cuero grueso rápido)"],
              [56,60,"Escórpidos del Sur","Escórpidos gigantes y basiliscos nv. 44–47"],
              [60,42,"Bestias Este","Basiliscos de costa y rocs camino a Bonvapor"]
            ],
            note: "Limpia rocs, hienas y basiliscos en el triángulo entre Gadgetzan, Dunemaul y Cavernas del Tiempo.",
          },
          fishing: {
            closed: false,
            loop: [[67,22],[69,34],[71,48],[64,64],[56,82]],
            spots: [
              [67,22,"Puerto Bonvapor","Muelle neutral junto a instructores"],
              [69,34,"Playa Norte-Este","Bancos de peces marinos 225–300"],
              [71,48,"Cala del Botín Perdido","Cardúmenes frecuentes frente a las cuevas piratas"],
              [64,64,"Costa Sureste","Anguilas Escamapétrea y Baúles de Mitril"],
              [56,82,"Playa Fin del Mundo","Extremo sur con mucha calma para subir a 300"]
            ],
            note: "Toda la costa este desde Puerto Bonvapor al sur es uno de los mejores tramos del juego para Pesca 225–300.",
          },
          cloth_drops: {
            closed: false,
            loop: [[37,14],[70,46],[40,58],[44,72]],
            spots: [
              [37,14,"Zul'Farrak","Mazmorra nv. 44–50: cientos de Paños de tejido mágico por run"],
              [70,46,"Cala del Botín Perdido (Piratas)","Campamento con respawn instantáneo y cofres llenos de Mageweave"],
              [40,58,"Complejo Dunemaul","Ogros nv. 45–48 -> Mageweave + ítems verdes"],
              [44,72,"Ruinas del Sur","Piratas y ogros cerca del valle silítido"]
            ],
            note: "Si vas solo, la Cala del Botín Perdido al sureste de Bonvapor es el mejor spot en abierto de Paño mágico.",
          },
          disenchant: {
            closed: false,
            loop: [[37,14],[70,46],[40,58]],
            spots: [
              [37,14,"Zul'Farrak","Verdes/azules ilvl 44–50 -> Dream Dust, Nether Essence y Large Radiant Shard"],
              [70,46,"Cala del Botín Perdido","Cofres en los barcos y drops verdes de los piratas"],
              [40,58,"Complejo Dunemaul","Ogros con alto ratio de armas verdes de nivel 44+"]
            ],
            note: "Zul'Farrak y los piratas de Lost Rigger Cove cubren el salto de Vision Dust a Dream Dust.",
          },
          default: {
            closed: true,
            loop: [[52,28],[38,18],[32,48],[40,74],[64,52],[67,22],[52,28]],
            spots: [
              [37,14,"Zul'Farrak","Mageweave y Dream Dust"],
              [67,22,"Puerto Bonvapor","Pesca 225–300"],
              [70,46,"Cala Botín Perdido","Piratas (Mageweave)"],
              [52,28,"Gadgetzan","Subasta neutral"]
            ],
            note: "Borde montañoso para Mitril; playa este para Pesca 225–300 y piratas del sureste para Mageweave.",
          },
        },
      },
      hinterlands: {
        name: "Tierras del Interior", lvl: "40–50", continent: "Reinos del Este", faction: "N",
        routes: {
          mining: {
            closed: true,
            loop: [[20,46],[34,40],[50,36],[64,24],[72,44],[75,64],[63,74],[48,68],[32,70],[22,58],[20,46]],
            spots: [
              [20,46,"Riscos de Pico Nidal","Laderas bajo el bastión Alianza (Mitril y Veraplata)"],
              [50,36,"Acantilados Norte","Pared rocosa entre Quel'Danil y Seradane"],
              [64,24,"Seradane","Colinas norte con Torio temprano y Mitril"],
              [75,64,"Colinas de Sañadiente","Ladera sobre el poblado Horda en la costa este"],
              [63,74,"Jintha'Alor","Terrazas exteriores con muchas vetas de Mitril"],
              [32,70,"Shadra'Alor","Riscos del sur con Veraplata frecuente"]
            ],
            note: "Circuito circular muy tranquilo para 205–255; combina Mitril con las primeras vetas de Torio en el este.",
          },
          herbalism: {
            closed: true,
            loop: [[32,48],[48,40],[64,26],[70,48],[60,64],[42,64],[26,56],[32,48]],
            spots: [
              [32,48,"Avanzada Quel'Danil","Base en el oeste con hierbas nv. 40+"],
              [48,40,"Bosque Central","Alta densidad de Solea (Sungrass) y Mosto de oro"],
              [64,26,"Claros de Seradane","Loto cárdeno ocasional (Purple Lotus) en las ruinas"],
              [70,48,"Selva Oriental","Blindweed y Gromsblood en las laderas hacia el mar"],
              [60,64,"Valle de Jintha'Alor","Sangre de Grom y Loto cárdeno al pie de las ruinas"]
            ],
            note: "Es la zona más rentable del nivel 40–50 para acumular Sungrass (Solea) y Purple Lotus sin pvp constante.",
          },
          cloth_drops: {
            closed: false,
            loop: [[48,66],[63,74],[34,72],[58,40]],
            spots: [
              [48,66,"El Altar de Zul","Trols nv. 44–47 en campo abierto (muy fácil en solitario)"],
              [63,74,"Jintha'Alor","Templo escalonado de trols nv. 46–50 (top Paño de tejido mágico)"],
              [34,72,"Shadra'Alor","Ruinas del suroeste con trols y arañas"],
              [58,40,"Roca Oculta","Moco y trols del centro-norte"]
            ],
            note: "Las primeras gradas de Jintha'Alor y el Altar de Zul rinden Mageweave muy rápido.",
          },
          disenchant: {
            closed: false,
            loop: [[48,66],[63,74],[34,72]],
            spots: [
              [48,66,"El Altar de Zul","Trols y cofres de piedra"],
              [63,74,"Jintha'Alor","Muchos cofres en las chozas y equipo verde ilvl 45–50 -> Dream Dust"],
              [34,72,"Shadra'Alor","Ruinas del suroeste con cofres y drops verdes de trols"]
            ],
            note: "Saquea las terrazas inferiores de Jintha'Alor y el Altar de Zul buscando verdes nv. 44–50.",
          },
          default: {
            closed: true,
            loop: [[24,48],[48,38],[68,36],[74,68],[48,68],[24,58],[24,48]],
            spots: [
              [14,44,"Pico Nidal","Hub Alianza"],
              [78,79,"Aldea Sañadiente","Hub Horda"],
              [48,40,"Bosque Central","Solea y Loto cárdeno"],
              [63,74,"Jintha'Alor","Mitril y Mageweave"]
            ],
            note: "Anillo excelente de Mitril, Loto cárdeno/Solea y Trols para Mageweave con menos competencia que Tanaris.",
          },
        },
      },
      ungoro: {
        name: "Cráter de Un'Goro", lvl: "48–55", continent: "Kalimdor", faction: "N",
        routes: {
          mining: {
            closed: true,
            loop: [[46,14],[62,18],[74,34],[76,56],[66,76],[48,84],[30,74],[24,52],[28,28],[46,14]],
            spots: [
              [46,14,"Refugio de los Marshal","Punto de inicio y reparaciones en la cueva norte"],
              [62,18,"Roca Fúngica (NE)","Paredes noreste con Torio pequeño y Enriquecido en cuevas"],
              [76,56,"Ladera Este","Pared del cráter muy rica en vetas de Torio"],
              [48,84,"Nido Silítido del Sur","Borde sur del cráter (Torio abundante junto a los nidos)"],
              [30,74,"Sendero del Terror","Acantilados occidentales hasta volver hacia el norte"],
              [50,49,"Cresta Humeante (Centro)","Opcional: volcán central con más nodos de Torio y Elementales"]
            ],
            note: "El mejor anillo circular 245→300 de todo Azeroth: pega la ruta a la pared del cráter y entra ocasionalmente a Cresta Humeante.",
          },
          herbalism: {
            closed: true,
            loop: [[46,18],[60,24],[70,46],[64,70],[46,74],[32,56],[32,32],[46,18]],
            spots: [
              [46,18,"Selva Norte","Dreamfoil (Hojasueño) y Mountain Silversage cerca de paredes"],
              [60,24,"Claros del Noreste","Golden Sansam y Sungrass entre la vegetación"],
              [70,46,"Pantano del Este","Dreamfoil abundante alrededor de las charcas"],
              [64,70,"Charcas del Sureste","Blindweed y Sungrass por todo el sector sur"],
              [32,56,"Aguas Termales Golakka","Dreamfoil, Mountain Silversage y aguas tranquilas"]
            ],
            note: "Un'Goro es una mina de oro en Herboristería 250→300: Dreamfoil, Silversage y Golden Sansam sin parar.",
          },
          skinning: {
            closed: true,
            loop: [[64,24],[70,48],[56,72],[34,68],[34,34],[64,24]],
            spots: [
              [64,24,"Gorilas de Roca Fúngica","Gorilas nv. 50–53 (Cuero basto rápido sin peligros)"],
              [70,48,"Pantano de Estegodones","Raptores y estegodones agrupados en el este"],
              [56,72,"Sendero Sur (Demosaurios)","¡Cuidado! Aquí patrullan los Demosaurios élite (Cuero de demosaurio muy valioso)"],
              [34,34,"Estegodones Noroeste","Cuero basto seguro de nv. 49–52"]
            ],
            note: "Para subir rápido 250–300 ve a gorilas y estegodones; si vas en equipo o nv.60 caza Demosaurios.",
          },
          cloth_drops: {
            closed: false,
            loop: [[64,18],[50,49],[72,62],[48,80]],
            spots: [
              [64,18,"Gorilas y Puntos de Cristal","Zonas con humanoides/campamentos esporádicos y cristales"],
              [50,49,"Cresta Humeante","Elementales de fuego (Esencia de fuego muy rentable)"],
              [72,62,"Cultistas al Sureste","Cultistas Crepusculares dispersos (Paño rúnico)"],
              [48,80,"Borde Silítido Sur","Cristales de poder (Azul/Verde/Rojo/Amarillo)"]
            ],
            note: "Nota: en Un'Goro hay pocos humanoides (mejor EPL o Winterspring para Runecloth), pero los elementales del centro dan Esencia de fuego.",
          },
          disenchant: {
            closed: false,
            loop: [[46,14],[64,18],[50,49],[48,80]],
            spots: [
              [46,14,"Misiones del Refugio Marshal","Casi todas las misiones dan recompensas verdes ilvl 50–55"],
              [50,49,"Cresta Humeante","Cofres en los bordes del volcán"],
              [48,80,"Sectores de Élites","Drops verdes/azules nv. 52–56 -> Illusion Dust"]
            ],
            note: "Aprovecha todas las misiones de Un'Goro para desencantar sus recompensas en Illusion Dust y Greater Eternal Essence.",
          },
          default: {
            closed: true,
            loop: [[46,14],[66,22],[74,52],[62,78],[32,74],[26,46],[46,14]],
            spots: [
              [46,14,"Refugio Marshal","Hub neutral norte"],
              [62,18,"Roca Fúngica","Torio y Dreamfoil"],
              [50,49,"Cresta Humeante","Volcán central"],
              [30,74,"Sendero Terror","Torio y Demosaurios"]
            ],
            note: "Anillo circular 245–300: pared exterior para Torio, selva media para Dreamfoil y estegodones para Cuero basto.",
          },
        },
      },
      winterspring: {
        name: "Cuna del Invierno", lvl: "53–60", continent: "Kalimdor", faction: "N",
        routes: {
          mining: {
            closed: true,
            loop: [[61,38],[69,48],[68,62],[58,76],[56,64],[48,50],[36,42],[46,32],[50,16],[62,22],[61,38]],
            spots: [
              [61,38,"Vista Eterna","Hub neutral goblin con subasta, yunque y forja"],
              [69,48,"Colinas Cardo de Hielo","Cueva y laderas de yetis con Torio Enriquecido frecuente"],
              [58,76,"Garganta Negro Rumor (Sur)","Mejor zona del juego para Torio Enriquecido y Cristales Arcanos (cuidado con demonios élite)"],
              [56,64,"Mazthoril","Laderas rocosas alrededor de los dragones azules"],
              [50,16,"Roca Sable de Hielo","Norte del valle con nodos de Torio poco disputados"]
            ],
            note: "Cardo de Hielo + Garganta Negro Rumor al sur son el tramo final definitivo de Minería 275–300.",
          },
          herbalism: {
            closed: true,
            loop: [[61,38],[64,24],[50,16],[38,34],[42,48],[62,56],[60,72],[61,38]],
            spots: [
              [61,38,"Vista Eterna","Punto de partida neutral"],
              [64,24,"Colinas Norte","Cardo de hielo (Icecap) constante en pendientes nevadas"],
              [50,16,"Roca Sable de Hielo","Icecap abundante junto a rocas"],
              [38,34,"Bosque Oeste (Timbermaw)","Salviargenta de montaña (Mountain Silversage) junto a los acantilados"],
              [62,56,"Laderas de Mazthoril","Icecap y spawns ocasionales de Loto negro"],
              [60,72,"Camino a Negro Rumor","Silversage e Icecap en la subida sur"]
            ],
            note: "Icecap crece exclusivamente aquí y en los montes de Silversage junto a rocas para cerrar 275–300 con máxima ganancia.",
          },
          skinning: {
            closed: true,
            loop: [[69,48],[62,56],[52,38],[50,18],[64,28],[69,48]],
            spots: [
              [69,48,"Colinas Cardo de Hielo","Yetis nv. 56–59: top de Classic para Cuero basto y pieles de yeti"],
              [62,56,"Llanuras de Quimeras","Quimeras y osos nv. 55–58 (¡Cuero de quimera muy caro!)"],
              [52,38,"Llanura de Vista Eterna","Osos rabiosos y sabres blancos"],
              [50,18,"Sables de Hielo (Norte)","Sables nv. 58–60 para desollar 280–300"]
            ],
            note: "Las colinas de Yetis al sureste de Vista Eterna son el punto de mayor rentabilidad para Desuello 265–300.",
          },
          cloth_drops: {
            closed: false,
            loop: [[67,38],[38,44],[50,28],[58,62],[58,82]],
            spots: [
              [67,38,"Aldea Nevada (Fúrbolgs)","Al lado de Vista Eterna: respawn instantáneo de Paño rúnico (Runecloth)"],
              [38,44,"Puesto Timbermaw","Fúrbolgs nv. 55–57 camino a Frondavil"],
              [50,28,"Aldea Estrella Fugaz","Elfos fantasma al noroeste de Vista Eterna"],
              [58,82,"Garganta Negro Rumor","Demonios élite nv. 59–60 (Paño de vil / Runecloth)"]
            ],
            note: "La Aldea Nevada al este de Vista Eterna permite farmear Runecloth y reputación Fauces de Madera a la vez.",
          },
          disenchant: {
            closed: false,
            loop: [[67,38],[69,48],[58,62],[58,82]],
            spots: [
              [67,38,"Aldea Nevada","Drops frecuentes de armas y piezas verdes nv. 54+"],
              [69,48,"Cueva Cardo de Hielo","Cofres dentro de la cueva yeti"],
              [58,82,"Negro Rumor","Élite con equipo verde/azul nv. 58–60 -> Illusion Dust & Eternal Essence"]
            ],
            note: "Limpia fúrbolgs y cofres de yetis/dragones para obtener equipo nv. 54–60.",
          },
          default: {
            closed: true,
            loop: [[61,38],[69,48],[60,76],[48,54],[38,38],[50,16],[61,38]],
            spots: [
              [61,38,"Vista Eterna","Hub neutral y subasta"],
              [69,48,"Colinas Cardo Hielo","Yetis (Cuero basto) y Torio"],
              [60,76,"Garganta Negro Rumor","Torio enriquecido"],
              [67,38,"Aldea Nevada","Paño rúnico en fúrbolgs"]
            ],
            note: "Todo un circuito alrededor de Vista Eterna para cerrar profesiones 275→300.",
          },
        },
      },
      epl: {
        name: "Tierras de la Peste del Este", lvl: "53–60", continent: "Reinos del Este", faction: "N",
        routes: {
          mining: {
            closed: true,
            loop: [[81,59],[78,34],[70,18],[52,22],[32,20],[22,34],[44,48],[56,68],[38,84],[64,84],[82,78],[81,59]],
            spots: [
              [81,59,"Capilla Esperanza de la Luz","Hub neutral con reparaciones y buzón"],
              [78,34,"Claro Nocivo","Zonas norte-este ricas en Torio Enriquecido y Gusanos"],
              [70,18,"Zul'Mashar","Paredes del noreste alrededor de las ruinas trol"],
              [32,20,"Laderas Norte (Stratholme)","Vetas por todo el contorno montañoso norte"],
              [44,48,"Valle Fúngico","Cuevas nerubianas llenas de Torio Enriquecido"],
              [82,78,"Laderas Mano de Tyr","Riscos junto al bastión Escarlata"]
            ],
            note: "Bucle completo bordeando las paredes del mapa y bajando al Valle Fúngico: máxima densidad de Torio Enriquecido.",
          },
          herbalism: {
            closed: true,
            loop: [[34,34],[48,26],[68,30],[76,52],[60,70],[42,76],[44,48],[34,34]],
            spots: [
              [34,34,"Bosque de la Plaga","El mejor spot del juego para Plaguebloom (Flor de peste) y Dreamfoil"],
              [48,26,"Paso Norte","Mountain Silversage pegado a las rocas"],
              [68,30,"Claro Nocivo","Plaguebloom y Loto negro en spawns de zona"],
              [60,70,"Encrucijada de Corin","Claridad central con Golden Sansam y Plaguebloom"],
              [42,76,"Llanuras de Villa Darrow","Llanura sur rica en Hojasueño"]
            ],
            note: "Bosque de la Plaga al noroeste y el Claro Nocivo son el epicentro absoluto de Plaguebloom (285–300).",
          },
          cloth_drops: {
            closed: false,
            loop: [[84,82],[74,60],[58,70],[34,34],[31,13]],
            spots: [
              [84,82,"Mano de Tyr","Cruzada Escarlata nv. 55–59 élite (en grupo o nv.60 solo: top Paño rúnico y oro)"],
              [74,60,"Torres y Campamentos Este","Cruzados Escarlata no-élites alrededor de Capilla Esperanza"],
              [58,70,"Encrucijada de Corin","No-muertos densos fáciles de farmear en solitario (Runecloth)"],
              [34,34,"Bosque de la Plaga","Plaga nv. 54–57"],
              [31,13,"Stratholme","Mazmorra nv. 58–60 (sacos de Paño rúnico y Orbes)"]
            ],
            note: "Mano de Tyr y Stratholme rinden el máximo volumen de Paño rúnico y oro bruto de todo Classic.",
          },
          disenchant: {
            closed: false,
            loop: [[31,13],[84,82],[58,70],[34,34]],
            spots: [
              [31,13,"Stratholme","Mazmorra endgame -> Illusion Dust, Greater Eternal Essence y Large Brilliant Shards"],
              [84,82,"Mano de Tyr","Cofres y equipo verde/azul Escarlata nv. 55–59"],
              [58,70,"Encrucijada de Corin","Drops verdes frecuentes nv. 54–57"]
            ],
            note: "Stratholme y los cofres de Mano de Tyr abastecen todo lo necesario para Encantamiento 265→300.",
          },
          default: {
            closed: true,
            loop: [[81,59],[78,34],[50,24],[32,32],[44,48],[56,72],[84,80],[81,59]],
            spots: [
              [34,34,"Bosque de la Plaga","Top Plaguebloom"],
              [31,13,"Stratholme","Runecloth y shards endgame"],
              [84,82,"Mano de Tyr","Cruzada Escarlata"],
              [81,59,"Capilla Esperanza","Base neutral"]
            ],
            note: "Centro absoluto de materiales endgame: Plaguebloom en el noroeste, Torio en Valle Fúngico y Paño rúnico al sureste.",
          },
        },
      },
      azshara: {
        name: "Azshara", lvl: "45–55", continent: "Kalimdor", faction: "N",
        routes: {
          herbalism: {
            closed: true,
            loop: [[24,52],[36,36],[50,20],[72,22],[64,30],[38,53],[34,68],[54,78],[26,68],[24,52]],
            spots: [
              [24,52,"Valormok","Base Horda en el centro-oeste"],
              [36,36,"Bosque Noroeste","Llanura de Mountain Silversage y Dreamfoil"],
              [50,20,"Bosque del Norte","¡El spot clásico de Dreamfoil y Golden Sansam sin gente!"],
              [72,22,"Acantilados Noreste","Vetas y Silversage mirando hacia la bahía"],
              [38,53,"Ruinas de Eldarath","Sátiros y mucha Dreamfoil/Sungrass entre columnas"],
              [54,78,"Cresta Sur","Peninsula meridional con Silversage y Loto cárdeno"]
            ],
            note: "Sigue la herradura de tierra firme sin bajar al mar: Azshara es la mejor zona relajada para Dreamfoil y Silversage.",
          },
          fishing: {
            closed: false,
            loop: [[54,32],[72,38],[50,48],[54,66],[64,82]],
            spots: [
              [54,32,"Bahía de las Tempestades Norte","Bancos marinos de alta rentabilidad (250–300)"],
              [72,38,"Costa Templo de Arkkoran","Bancos frecuentes y Restos Flotantes"],
              [50,48,"Costa Oeste de la Bahía","Cardúmenes de Elemental de Agua y Anguilas Escamapétrea"],
              [54,66,"Bahía Sur","Aguas tranquilas lejos de los gigantes"],
              [64,82,"Costa Cresta Cuervo","Tramo final de la bahía (275–300)"]
            ],
            note: "La Bahía de las Tempestades es imprescindible para Pesca 250–300: charcos de Esencia de Agua y Anguilas Escamapétrea.",
          },
          cloth_drops: {
            closed: false,
            loop: [[38,53],[54,28],[76,44],[66,78]],
            spots: [
              [38,53,"Ruinas de Eldarath","Altos Elfos y Sátiros nv. 48–52 (Mageweave y Runecloth temprano)"],
              [54,28,"Campamento Elfos de Sangre","Campamentos norte con alta tasa de Runecloth"],
              [76,44,"Templo de Arkkoran","Nagas nv. 51–54 (Paño rúnico y perlas doradas)"],
              [66,78,"Costa Nagas Sur","Nagas en las playas del sur (Perlas + Runecloth)"]
            ],
            note: "Los elfos de sangre y nagas de Azshara combinan Paño rúnico temprano con probabilidad de Perla Dorada.",
          },
          default: {
            closed: true,
            loop: [[24,52],[48,22],[72,24],[38,53],[58,76],[26,68],[24,52]],
            spots: [
              [24,52,"Valormok","Base Horda"],
              [38,53,"Ruinas Eldarath","Dreamfoil y Mageweave/Runecloth"],
              [54,48,"Bahía Tempestades","Top Pesca 250–300"],
              [76,44,"Templo Arkkoran","Nagas"]
            ],
            note: "Bahía de las Tempestades para Pesca 250–300 y la herradura terrestre norte/sur para Dreamfoil y Silversage.",
          },
        },
      },
    };

export const EXPERT_GATHER_PHASES = {
      mining: [
        { id: "m1", tierName: "Aprendiz", charLvl: "Nv. 1–15", gatherFrom: 1, gatherTo: 65, craftFrom: 1, craftTo: 75,
          targets: "Vetas de Cobre · Piedra basta",
          zonesA: [{ id: "elwynn", note: "Norte y minas Fargodeep/Jasperlode" }, { id: "dun_morogh", note: "Anillo exterior y Gol'Bolar" }, { id: "darkshore", note: "Acantilados al este" }],
          zonesH: [{ id: "durotar", note: "Risco Trueno y barrancos centrales" }, { id: "tirisfal", note: "Colinas del norte y Escarlata" }, { id: "mulgore", note: "Mina Ventura y riscos" }],
          trainerTipA: "Forjaz (Sala de Armeros) o Villadorada · Entrena Oficial (150) al llegar a skill 50 y nv.10.",
          trainerTipH: "Orgrimmar (Valle del Honor) o Entrañas · Entrena Oficial (150) al skill 50 y nv.10.",
          expertTip: "Funde todo el cobre en barra antes del 50 y guarda cada Piedra basta: las necesitarás para Piedra de pulir basta / Pólvora.",
          yields: [[2840, 90], [2835, 35], [774, 2], [818, 2]] },
        { id: "m2", tierName: "Oficial", charLvl: "Nv. 15–28", gatherFrom: 65, gatherTo: 125, craftFrom: 75, craftTo: 150,
          targets: "Vetas de Estaño (Tin) y Plata · Piedra común",
          zonesA: [{ id: "loch_modan", note: "Mejor ruta 65–125 por el perímetro del lago" }, { id: "redridge", note: "Cavernas Rethban y colinas norte" }, { id: "wetlands", note: "Crestas del centro-este" }],
          zonesH: [{ id: "barrens", note: "Laderas entre Oasis y Camino Sur" }, { id: "hillsbrad", note: "Cueva Yetis y minas oeste" }, { id: "stonetalon", note: "Windshear Crag" }],
          trainerTipA: "Entrena Experto (225) al skill 125 y nv.20 en Forjaz/Ventormenta.",
          trainerTipH: "Entrena Experto (225) al skill 125 y nv.20 en Orgrimmar/Cima del Trueno.",
          expertTip: "Convierte el Estaño sobrante + Cobre en Barras de Bronce (te sube hasta 115 tanto Minería como ingeniería/herrería).",
          yields: [[2841, 90], [3576, 35], [2842, 16], [2836, 40]] },
        { id: "m3", tierName: "Experto", charLvl: "Nv. 28–40", gatherFrom: 125, gatherTo: 175, craftFrom: 150, craftTo: 215,
          targets: "Depósitos de Hierro y Oro · Piedra pesada",
          zonesA: [{ id: "arathi", note: "Cueva Drywhisker y muralla sur" }, { id: "ashenvale", note: "Vetas en claros norte/sur" }, { id: "stv", note: "Colinas orientales y Crystalvein" }],
          zonesH: [{ id: "arathi", note: "Cueva Drywhisker junto a Sentencia" }, { id: "thousand_needles", note: "Paredes del cañón y Splithoof" }, { id: "desolace", note: "Cordillera este" }],
          trainerTipA: "En skill 155–165 funde el Oro acumulado; prepara 200+ para Artesano en nv.35.",
          trainerTipH: "Funde Acero con Carbón al 165 si vas a Herrería; prepárate para Artesano al nv.35.",
          expertTip: "Guarda toda la Piedra pesada (Heavy Stone): sube gratis de 150 a ~175 haciendo Piedra de pulir o Pólvora pesada.",
          yields: [[3575, 85], [3859, 25], [3577, 20], [2838, 60]] },
        { id: "m4", tierName: "Experto+", charLvl: "Nv. 40–50", gatherFrom: 175, gatherTo: 245, craftFrom: 215, craftTo: 260,
          targets: "Depósitos de Mitril y Veraplata · Piedra sólida",
          zonesA: [{ id: "badlands", note: "Anillo completo perimetral: máxima densidad de Mitril" }, { id: "tanaris", note: "Bordes montañosos del desierto" }, { id: "hinterlands", note: "Anillo sin apenas competencia" }],
          zonesH: [{ id: "badlands", note: "Sale desde Kargath bordeando toda la zona" }, { id: "tanaris", note: "Cordillera oeste y sur" }, { id: "feralas", note: "Cuevas yetis y barrancos" }],
          trainerTipA: "Entrena Artesano (300) al skill 200 y nv.35 en Forjaz.",
          trainerTipH: "Entrena Artesano (300) al skill 200 y nv.35 en Orgrimmar.",
          expertTip: "En Tierras Inhóspitas un solo circuito suele bastar para juntar Mitril + Piedra sólida y cubrir el tramo 215–260.",
          yields: [[3860, 160], [6037, 25], [7912, 85]] },
        { id: "m5", tierName: "Artesano", charLvl: "Nv. 50–60", gatherFrom: 245, gatherTo: 300, craftFrom: 260, craftTo: 300,
          targets: "Torio, Torio Enriquecido, Pitchblende (Forever) · Piedra densa",
          zonesA: [{ id: "ungoro", note: "Anillo exterior completo: el estándar de oro 245–300" }, { id: "winterspring", note: "Colinas este y gargantas para 275+" }, { id: "epl", note: "Bordes este y oeste" }],
          zonesH: [{ id: "ungoro", note: "Circuito horario alrededor del cráter" }, { id: "winterspring", note: "Base en Vista Eterna para Rich Thorium" }, { id: "epl", note: "Desde Capilla de la Esperanza" }],
          trainerTipA: "Al 290+ solo suben Torio Enriquecido y fundir Azerothium/Torio en Forever.",
          trainerTipH: "Los Cristales Arcanos de Rich Thorium financian casi todo el 275–300 si vendes excedentes.",
          expertTip: "No dejes pasar ningún nodo de Torio pequeño en Un'Goro: el respawn es por zonas y despeja para Rich Thorium.",
          yields: [[12359, 170], [12365, 90], [249426, 20]] },
      ],
      herbalism: [
        { id: "h1", tierName: "Aprendiz", charLvl: "Nv. 1–15", gatherFrom: 1, gatherTo: 75, craftFrom: 1, craftTo: 75,
          targets: "Flor de paz, Hojaplata, Raíz de tierra",
          zonesA: [{ id: "elwynn", note: "Lago Cristal, Villadorada y bosque norte" }, { id: "dun_morogh", note: "Llanuras de Kharanos y crestas" }, { id: "darkshore", note: "Costas y claros del centro" }],
          zonesH: [{ id: "tirisfal", note: "Campos alrededor de Rémol" }, { id: "mulgore", note: "Pradera abierta alrededor del Lago Stonebull" }, { id: "durotar", note: "Laderas de Cerrotajo y río oeste" }],
          trainerTipA: "Entrena Oficial (150) al skill 50 y nv.10 en Ventormenta/Forjaz/Darnassus.",
          trainerTipH: "Entrena Oficial (150) al skill 50 y nv.10 en Orgrimmar/Entrañas/Cima del Trueno.",
          expertTip: "En Alquimia basta Flor de paz + Hojaplata para subir 1–60 gratis convirtiéndolo en Minor Healing Potion.",
          yields: [[2447, 70], [765, 70], [2449, 45]] },
        { id: "h2", tierName: "Oficial", charLvl: "Nv. 15–28", gatherFrom: 75, gatherTo: 150, craftFrom: 75, craftTo: 150,
          targets: "Marregal, Brezospina, Hierba cardenal, Algas",
          zonesA: [{ id: "wetlands", note: "La mejor zona Alianza para Brezospina y Algas" }, { id: "redridge", note: "Alrededores de Villa del Lago" }, { id: "loch_modan", note: "Orillas del gran lago" }],
          zonesH: [{ id: "barrens", note: "Oasis y laderas centrales" }, { id: "hillsbrad", note: "Campos y ribera del río" }, { id: "stonetalon", note: "Lago Mirkfallon y cañones" }],
          trainerTipA: "Entrena Experto (225) al skill 125 y nv.20 en ciudades principales.",
          trainerTipH: "Entrena Experto (225) al skill 125 y nv.20 en ciudades principales.",
          expertTip: "Las Algas estranguladoras (Stranglekelp) junto al agua tienen gran demanda para Free Action Potion y Agua Respiratoria.",
          yields: [[785, 65], [2450, 75], [2453, 55], [3820, 40]] },
        { id: "h3", tierName: "Experto", charLvl: "Nv. 28–40", gatherFrom: 150, gatherTo: 215, craftFrom: 150, craftTo: 215,
          targets: "Acero salvaje, Sangrerregia, Pálida, Espina de oro",
          zonesA: [{ id: "swamp_sorrows", note: "Charcas repletas de Pálida (Blindweed)" }, { id: "arathi", note: "Wild Steelbloom y Espina de oro" }, { id: "stv", note: "Selva norte y ruinas" }],
          zonesH: [{ id: "swamp_sorrows", note: "Base en Rocal: la mejor zona de Pálida del juego" }, { id: "stv", note: "Desde Grom'gol por la selva" }, { id: "arathi", note: "Desde Sentencia por las colinas" }],
          trainerTipA: "Entrena Artesano (300) al skill 200 y nv.35.",
          trainerTipH: "Entrena Artesano (300) al skill 200 y nv.35.",
          expertTip: "Pantano de las Penas (Blindweed + Goldthorn) permite subir sin parar de 170 a 225 y abastece pociones clave.",
          yields: [[3355, 45], [3356, 65], [3357, 45], [3821, 55], [8839, 75]] },
        { id: "h4", tierName: "Experto+", charLvl: "Nv. 40–50", gatherFrom: 215, gatherTo: 265, craftFrom: 215, craftTo: 260,
          targets: "Solea, Khadgar, Loto cárdeno, Gromsblood",
          zonesA: [{ id: "hinterlands", note: "Anillo de Solea y Loto cárdeno en ruinas" }, { id: "feralas", note: "Selva de Dire Maul y río" }, { id: "tanaris", note: "Pocas hierbas; prioriza Feralas/Hinterlands" }],
          zonesH: [{ id: "hinterlands", note: "Desde Sañadiente hacia Jintha'Alor" }, { id: "feralas", note: "Base en Campamento Mojache" }, { id: "azshara", note: "Ruinas de Eldarath" }],
          trainerTipA: "Con 250+ ya recoges Dreamfoil y Sansam dorado.",
          trainerTipH: "En Feralas puedes alternar Herboristería con cofres/ruinas de Dire Maul.",
          expertTip: "La Solea (Sungrass) es la columna vertebral de 215–265 en Alquimia por sus pociones y elixires baratos.",
          yields: [[8838, 120], [8836, 30], [8846, 35]] },
        { id: "h5", tierName: "Artesano", charLvl: "Nv. 50–60", gatherFrom: 265, gatherTo: 300, craftFrom: 260, craftTo: 300,
          targets: "Hojasueño, Salviargenta, Flor de peste, Setas, Loto negro",
          zonesA: [{ id: "ungoro", note: "Mejor bucle de Dreamfoil + Golden Sansam" }, { id: "epl", note: "Plaguebloom y Silversage entre tumbas" }, { id: "winterspring", note: "Icecap y Loto negro en cumbres" }],
          zonesH: [{ id: "ungoro", note: "Anillo exterior y Roca Fúngica para setas" }, { id: "epl", note: "Plaguebloom de altísimo valor en subasta" }, { id: "winterspring", note: "Montañas de Vista Eterna para Icecap" }],
          trainerTipA: "Equipar guantes +5 Herboristería evita fallos al recolectar Loto negro / Icecap.",
          trainerTipH: "En Forever AH las plantas de raid (Plaguebloom, Dreamfoil, Icecap) dejan margen altísimo.",
          expertTip: "Si vendes Plaguebloom/Dreamfoil caros, muchas veces financian tus últimos 25 puntos comprando materiales de menor coste.",
          yields: [[13463, 75], [13464, 70], [13465, 55], [13466, 55], [13467, 45]] },
      ],
      skinning: [
        { id: "s1", tierName: "Aprendiz", charLvl: "Nv. 1–16", gatherFrom: 1, gatherTo: 75, craftFrom: 1, craftTo: 75,
          targets: "Cuero ruinoso y Cuero ligero (lobos, jabalíes, zancudos)",
          zonesA: [{ id: "elwynn", note: "Lobos y osos alrededor de Villadorada" }, { id: "dun_morogh", note: "Jabalíes y lobos de Kharanos" }, { id: "darkshore", note: "Zancudos de la costa" }],
          zonesH: [{ id: "durotar", note: "Jabalíes y escorpiones de Cerrotajo" }, { id: "mulgore", note: "Zancudos y pumas por toda la llanura" }, { id: "tirisfal", note: "Murciélagos y lobos" }],
          trainerTipA: "Compra Cuchillo de desollar antes de salir; Oficial al skill 50 y nv.10.",
          trainerTipH: "Compra Cuchillo de desollar; Oficial al skill 50 y nv.10.",
          expertTip: "No tires los Pellejos ligeros (Light Hide): cúralos con Sal para subir sin gastar cuero.",
          yields: [[2318, 175], [783, 12]] },
        { id: "s2", tierName: "Oficial", charLvl: "Nv. 16–30", gatherFrom: 75, gatherTo: 150, craftFrom: 75, craftTo: 150,
          targets: "Cuero mediano y Pellejo mediano",
          zonesA: [{ id: "wetlands", note: "Raptores y crocoliscos del pantano" }, { id: "hillsbrad", note: "Yetis y osos al norte de Costasur" }, { id: "loch_modan", note: "Osos y águilas al este" }],
          zonesH: [{ id: "barrens", note: "Raptores, kodos y leones del sur" }, { id: "hillsbrad", note: "Yetis y leones junto a Molino Tarren" }, { id: "ashenvale", note: "Lobos y osos centrales" }],
          trainerTipA: "Entrena Experto (225) al skill 125 y nv.20.",
          trainerTipH: "Entrena Experto (225) al skill 125 y nv.20.",
          expertTip: "La fórmula de skill desollable es: Nivel máximo del mob = floor(Skill / 5). Sube primero con mobs nv.20–26.",
          yields: [[2319, 130], [4232, 16]] },
        { id: "s3", tierName: "Experto", charLvl: "Nv. 30–45", gatherFrom: 150, gatherTo: 225, craftFrom: 150, craftTo: 225,
          targets: "Cuero pesado y Cuero grueso (tigres, panteras, tortugas, yetis)",
          zonesA: [{ id: "stv", note: "Campamento Nesingwary: el paraíso del desuello 30–42" }, { id: "arathi", note: "Raptores de Witherbark y tierras centrales" }, { id: "feralas", note: "Yetis y lobos en el oeste" }],
          zonesH: [{ id: "stv", note: "Tigres y panteras al norte de Grom'gol" }, { id: "thousand_needles", note: "Tortugas/basiliscos de las Salinas" }, { id: "feralas", note: "Cuevas de yetis cerca de Mojache" }],
          trainerTipA: "Entrena Artesano (300) al skill 200 y nv.35.",
          trainerTipH: "Entrena Artesano (300) al skill 200 y nv.35.",
          expertTip: "Tuercespina + Salinas de Mil Agujas + Yetis de Feralas te dan el 100% del Cuero pesado/grueso mientras subes de nivel.",
          yields: [[4234, 145], [4304, 110], [4235, 14]] },
        { id: "s4", tierName: "Artesano", charLvl: "Nv. 45–60", gatherFrom: 225, gatherTo: 300, craftFrom: 225, craftTo: 300,
          targets: "Cuero basto (Rugged), Escamas de demosaurio",
          zonesA: [{ id: "ungoro", note: "Bestias y demosaurios (oro altísimo en escamas)" }, { id: "winterspring", note: "Yetis de Colinas Cardo Hielo (spawn rapidísimo)" }, { id: "tanaris", note: "Tortugas y gusanos del sur" }],
          zonesH: [{ id: "winterspring", note: "Cuevas de yetis cerca de Vista Eterna" }, { id: "ungoro", note: "Raptors, gorilas y demosaurios" }, { id: "tanaris", note: "Costa y dunas del sur" }],
          trainerTipA: "Lleva encantamiento +5 Desuello o Pip's Skinner para desollar jefes nv.62+.",
          trainerTipH: "Las Escamas de demosaurio de Un'Goro son de los drops mejor pagados de Classic.",
          expertTip: "Los yetis de Cuna del Invierno caen rápido y sueltan Cuero basto casi al 100%, ideal para 250–300 en Peletería.",
          yields: [[8170, 180], [8171, 14]] },
      ],
      fishing: [
        { id: "f1", tierName: "Aprendiz", charLvl: "Nv. 1–16", gatherFrom: 1, gatherTo: 75, craftFrom: 1, craftTo: 75,
          targets: "Pez pequeño brillante, Caballa arco iris",
          zonesA: [{ id: "elwynn", note: "Lago Cristal junto a Villadorada" }, { id: "darkshore", note: "Muelle de Auberdine" }, { id: "dun_morogh", note: "Lago Helado" }],
          zonesH: [{ id: "durotar", note: "Costa de Sen'jin y ríos" }, { id: "tirisfal", note: "Lago Aguasclaras" }, { id: "mulgore", note: "Lago Stonebull en Poblado Pezuña" }],
          trainerTipA: "Compra Caña y Cebo brillante (+25) en el vendedor junto al lago.",
          trainerTipH: "Compra Caña y Cebo brillante (+25) para evitar peces escapados.",
          expertTip: "Cada pez pescado en 1–75 sube Cocina al instante con las recetas iniciales de 1 cobre.",
          yields: [[6291, 55], [6303, 25]] },
        { id: "f2", tierName: "Oficial", charLvl: "Nv. 16–30", gatherFrom: 75, gatherTo: 150, craftFrom: 75, craftTo: 150,
          targets: "Pargo de quijada larga, Bagre bigotudo, Deviate Fish",
          zonesA: [{ id: "loch_modan", note: "Orillas del gran lago" }, { id: "redridge", note: "Lago Everstill junto al muelle" }, { id: "wetlands", note: "Puerto Menethil" }],
          zonesH: [{ id: "barrens", note: "Los 3 Oasis (Deviate Fish para Savory Delight)" }, { id: "hillsbrad", note: "Río y costas de Costasur" }, { id: "stonetalon", note: "Lago Mirkfallon" }],
          trainerTipA: "Entrena Oficial al 50 y compra Experto en Pesca (libro de Nat Pagle / Bahía del Botín).",
          trainerTipH: "En Los Baldíos puedes pescar Pez descarriado (Savory Deviate Delight) y venderlo muy caro en AH.",
          expertTip: "Aplica cebos de +50 siempre para pescar en zonas de skill más alto sin penalización.",
          yields: [[6289, 55], [6308, 45], [6361, 20]] },
        { id: "f3", tierName: "Experto", charLvl: "Nv. 30–45", gatherFrom: 150, gatherTo: 225, craftFrom: 150, craftTo: 225,
          targets: "Trucha cabeza mitril, Bacalao escamarroca",
          zonesA: [{ id: "stv", note: "Bahía del Botín y costa oeste" }, { id: "swamp_sorrows", note: "Playas de Costa Bruma" }, { id: "desolace", note: "Costa oeste y Nasas" }],
          zonesH: [{ id: "stv", note: "Muelle de Grom'gol y Bahía del Botín" }, { id: "swamp_sorrows", note: "Costa Bruma al este de Rocal" }, { id: "desolace", note: "Puerto de Cazador Sombrío" }],
          trainerTipA: "Misión de Artesano (225→300) con Nat Pagle en Marjal Revolcafango al nv.35.",
          trainerTipH: "Misión de Artesano (225→300) con Nat Pagle en Marjal Revolcafango al nv.35.",
          expertTip: "Usa Atractor de peces acuadinámico (+100 Pesca) en zonas 35+ para evitar que se escape la captura.",
          yields: [[8365, 55], [6362, 45], [4603, 35]] },
        { id: "f4", tierName: "Artesano", charLvl: "Nv. 45–60", gatherFrom: 225, gatherTo: 300, craftFrom: 225, craftTo: 300,
          targets: "Pargo nocturno, Calamar invernal, Salmón solescama, Anguila piedra",
          zonesA: [{ id: "tanaris", note: "Playas de Bonvapor: Solescama y Calamar" }, { id: "azshara", note: "Bahía de las Tormentas: máximo nivel de pesca" }, { id: "feralas", note: "Río Verdantis y costa de Plumaluna" }],
          zonesH: [{ id: "tanaris", note: "Puerto Bonvapor y Land's End" }, { id: "azshara", note: "Bahía de las Tormentas (Anguila y Esencias)" }, { id: "feralas", note: "Río Verdantis junto a Mojache" }],
          trainerTipA: "En 250–300 necesitas ~10 capturas por punto de habilidad.",
          trainerTipH: "En Forever AH las Anguilas Piedra y Solescama se venden rápido para consumibles de raid.",
          expertTip: "Pargo nocturno sale mejor de 18:00 a 06:00 servidor; Salmón solescama de 12:00 a 18:00.",
          yields: [[13759, 45], [13755, 35], [13760, 40], [13754, 30]] },
      ],
      cloth_drops: [
        { id: "c1", tierName: "Aprendiz", charLvl: "Nv. 5–16", gatherFrom: 1, gatherTo: 75, craftFrom: 1, craftTo: 75,
          targets: "Paño de lino (Linen Cloth) · Humanoides nv. 5–16",
          zonesA: [{ id: "elwynn", note: "Defias y Gnolls en Fargodeep / Norte" }, { id: "darkshore", note: "Nagas y sátiros costeros" }, { id: "dun_morogh", note: "Troggs y enanos hielo" }],
          zonesH: [{ id: "tirisfal", note: "Cruzada Escarlata y Molinos Agamand" }, { id: "durotar", note: "Kul Tiras de Tiragarde y Roca Cráneo" }, { id: "barrens", note: "Piratas de Trinquete y jabaespines" }],
          trainerTipA: "Entrena Oficial (150) al skill 50 y nv.10.",
          trainerTipH: "Entrena Oficial (150) al skill 50 y nv.10.",
          expertTip: "Los campamentos humanoides con respawn rápido de nivel 10–15 duplican el ratio de Lino por hora.",
          yields: [[2589, 180]] },
        { id: "c2", tierName: "Oficial", charLvl: "Nv. 16–28", gatherFrom: 75, gatherTo: 145, craftFrom: 75, craftTo: 145,
          targets: "Paño de lana (Wool Cloth) · Humanoides nv. 16–28",
          zonesA: [{ id: "wetlands", note: "Gnolls Mosshide y orcos de Dun Modr" }, { id: "redridge", note: "Orcos Roca Negra en el norte/este" }, { id: "duskwood", note: "Skeletos y Worgen" }],
          zonesH: [{ id: "hillsbrad", note: "Granjeros de Trabalomas y Durnholde" }, { id: "barrens", note: "Jabaespines del sur y Bael Modan" }, { id: "stonetalon", note: "Campamento Ventura" }],
          trainerTipA: "Minas de la Muerte y Mazmorras de Ventormenta sueltan sacos enormes de Lana.",
          trainerTipH: "Monasterio Escarlata (Cementerio) y Trabalomas cubren toda la Lana.",
          expertTip: "Convierte toda la Lana en Madejas antes de crear piezas para aprovechar cada punto naranja.",
          yields: [[2592, 160]] },
        { id: "c3", tierName: "Experto", charLvl: "Nv. 28–40", gatherFrom: 145, gatherTo: 210, craftFrom: 145, craftTo: 210,
          targets: "Paño de seda (Silk Cloth) · Humanoides nv. 28–40",
          zonesA: [{ id: "arathi", note: "Stromgarde y sindicato en Northfold" }, { id: "stv", note: "Trolls de Zul'Kunda y piratas de Bahía" }, { id: "desolace", note: "Centauros Gelkis/Magram" }],
          zonesH: [{ id: "arathi", note: "Stromgarde, trolls Witherbark y ogros" }, { id: "stv", note: "Piratas Velasangre al sur" }, { id: "thousand_needles", note: "Tauren Grimtotem" }],
          trainerTipA: "Entrena Artesano (300) al skill 200 y nv.35.",
          trainerTipH: "Entrena Artesano (300) al skill 200 y nv.35.",
          expertTip: "Monasterio Escarlata (Armería / Catedral) es el farm de Seda más rápido de Classic.",
          yields: [[4306, 220]] },
        { id: "c4", tierName: "Experto+", charLvl: "Nv. 40–50", gatherFrom: 210, gatherTo: 255, craftFrom: 210, craftTo: 255,
          targets: "Paño de tejido mágico (Mageweave) · Humanoides nv. 40–50",
          zonesA: [{ id: "tanaris", note: "Piratas de Lost Rigger Cove y Zul'Farrak" }, { id: "hinterlands", note: "Trolls de Jintha'Alor" }, { id: "feralas", note: "Gnoll/Ogres alrededor de Dire Maul" }],
          zonesH: [{ id: "tanaris", note: "Lost Rigger Cove al sureste de Bonvapor" }, { id: "hinterlands", note: "Aldea y templo de Jintha'Alor" }, { id: "azshara", note: "Elfos y sátiros de Eldarath" }],
          trainerTipA: "Zul'Farrak y Piratas de Tanaris sueltan Mageweave casi en cada pull.",
          trainerTipH: "Tanaris (piratas al sureste) tiene respawn instantáneo y cofre tras cofre de Mageweave.",
          expertTip: "Saca también Heavy/Mageweave Bandages si llevas Primeros Auxilios en paralelo.",
          yields: [[4338, 180]] },
        { id: "c5", tierName: "Artesano", charLvl: "Nv. 50–60", gatherFrom: 255, gatherTo: 300, craftFrom: 255, craftTo: 300,
          targets: "Paño rúnico (Runecloth) · Humanoides nv. 50–60",
          zonesA: [{ id: "epl", note: "Cruzada Escarlata en Mano de Tyr y Stratholme" }, { id: "winterspring", note: "Fúrbolgs de Timbermaw y demonios sur" }, { id: "azshara", note: "Elfos de Sangre y Naga" }],
          zonesH: [{ id: "epl", note: "Campamentos Escarlata en el este/sur" }, { id: "winterspring", note: "Aldea Nevada al oeste de Vista Eterna" }, { id: "ungoro", note: "Cultistas al sureste" }],
          trainerTipA: "Mano de Tyr en Tierras de la Peste del Este es top tanto en Runecloth como en oro bruto.",
          trainerTipH: "Scholomance / Stratholme / Mano de Tyr aseguran Paño rúnico sin gastar en AH.",
          expertTip: "Guarda parte del Paño rúnico para bolsas (Runecloth Bag) y recetas de alto valor post-280.",
          yields: [[14047, 200]] },
      ],
      disenchant: [
        { id: "d1", tierName: "Aprendiz", charLvl: "Nv. 5–20", gatherFrom: 1, gatherTo: 75, craftFrom: 1, craftTo: 75,
          targets: "Equipo verde nv. 5–20 → Strange Dust & Lesser Magic Essence",
          zonesA: [{ id: "elwynn", note: "Minas/Defias y Minas de la Muerte" }, { id: "wetlands", note: "Humanoides de nivel 18–22" }],
          zonesH: [{ id: "durotar", note: "Cueva Sima Ígnea (RFC) y misiones" }, { id: "barrens", note: "Cuevas de los Lamentos (WC) · verdes constantes" }],
          trainerTipA: "Desencantar requiere Encantamiento 1 y personaje nv. 5.",
          trainerTipH: "Desencantar requiere Encantamiento 1 y personaje nv. 5.",
          expertTip: "Si activas 'Desencantar 1–50' o usas verdes BoE baratos de AH (<15s), subes los primeros niveles casi gratis.",
          yields: [[10940, 100], [10938, 28]] },
        { id: "d2", tierName: "Oficial", charLvl: "Nv. 20–30", gatherFrom: 75, gatherTo: 150, craftFrom: 75, craftTo: 150,
          targets: "Equipo verde nv. 21–30 → Soul Dust & Lesser Astral Essence",
          zonesA: [{ id: "wetlands", note: "Mazmorras de Ventormenta / Gnomeregan" }, { id: "hillsbrad", note: "Drops verdes nv. 22–29" }],
          zonesH: [{ id: "hillsbrad", note: "Horado Rajacieno (RFK) y Trabalomas" }, { id: "ashenvale", note: "Cavernas de Brazanegra (BFD)" }],
          trainerTipA: "Al skill 75 ya necesitas Soul Dust (verdes ilvl 26–35).",
          trainerTipH: "En Forever, cualquier pieza verde de misión que no equipes desencántala al instante.",
          expertTip: "Compara el precio de venta al NPC vs polvo en AH: las armas suelen dar más esencias (y suben mucho valor).",
          yields: [[11083, 95], [10998, 22], [11082, 18]] },
        { id: "d3", tierName: "Experto", charLvl: "Nv. 30–42", gatherFrom: 150, gatherTo: 225, craftFrom: 150, craftTo: 225,
          targets: "Equipo verde nv. 31–42 → Vision Dust & Mystic Essence",
          zonesA: [{ id: "stv", note: "Trolls/Piratas + Monasterio Escarlata" }, { id: "arathi", note: "Stromgarde y cofres" }],
          zonesH: [{ id: "stv", note: "Tuercespina + Monasterio Escarlata (SM)" }, { id: "badlands", note: "Uldaman (ilvl 38–45)" }],
          trainerTipA: "Entrena Artesano con Annora dentro de Uldaman (o tu instructor en ciudades de Forever).",
          trainerTipH: "SM Catedral/Armería produce decenas de verdes para Vision Dust.",
          expertTip: "Usa nuestro preset ✨ Shuffle DE en la pestaña 2 para ver qué equipo crafteable sale más barato fabricar y desencantar.",
          yields: [[11137, 100], [11134, 24], [11135, 20]] },
        { id: "d4", tierName: "Experto+", charLvl: "Nv. 42–50", gatherFrom: 225, gatherTo: 265, craftFrom: 225, craftTo: 265,
          targets: "Equipo verde nv. 43–50 → Dream Dust & Nether Essence",
          zonesA: [{ id: "tanaris", note: "Zul'Farrak y Maraudon" }, { id: "feralas", note: "Dire Maul exterior y yetis" }],
          zonesH: [{ id: "tanaris", note: "Zul'Farrak (verdes ilvl 44–50)" }, { id: "hinterlands", note: "Jintha'Alor" }],
          trainerTipA: "Dream Dust y Greater Nether Essence tienen alta demanda en 225–265.",
          trainerTipH: "Guarda las Large Radiant / Small Brilliant Shards si planeas recetas de armas.",
          expertTip: "Las armaduras verdes ilvl 41–50 dan de 2 a 5 Dream Dust con alta eficiencia.",
          yields: [[11176, 90], [11174, 22], [11175, 18]] },
        { id: "d5", tierName: "Artesano", charLvl: "Nv. 50–60", gatherFrom: 265, gatherTo: 300, craftFrom: 265, craftTo: 300,
          targets: "Equipo verde/azul nv. 51–60 → Illusion Dust, Eternal Essence, Shards",
          zonesA: [{ id: "epl", note: "Stratholme, Scholomance y Mano de Tyr" }, { id: "winterspring", note: "Élite azul y cofres de Cuna del Invierno" }],
          zonesH: [{ id: "epl", note: "Stratholme / Scholomance / Mano de Tyr" }, { id: "ungoro", note: "Drops de élite y recompensas" }],
          trainerTipA: "Skill 265–300 consume Illusion Dust y Greater Eternal Essence.",
          trainerTipH: "A partir del 285 muchos encantamientos de arma/capa se venden con margen neto positivo.",
          expertTip: "Haz el Shuffle de Sastrería/Peletería ilvl 50+ si Illusion Dust está caro en subasta.",
          yields: [[16204, 65], [16202, 18], [16203, 14]] },
      ],
    };


const $ = (id) => document.getElementById(id);
const hideHoverTip = () => {
  const el = $("hover-wow-tip");
  if (el) el.classList.add("hidden");
};

export function renderZoneMapSvg(zoneId, gatherType = "default", opts = {}) {
      const z = ZONE_MAPS[zoneId];
      if (!z) return `<div class="atlas-map-wrap p-3 text-xs text-[var(--muted-foreground)]">Mapa no disponible para ${esc(zoneId)}.</div>`;
      const activeKey = z.routes?.[gatherType] ? gatherType : "default";
      const route = z.routes?.[activeKey] || z.routes?.default || { loop: [], spots: [], note: "", closed: true };
      const rMeta = ROUTE_STYLE_META[activeKey] || ROUTE_STYLE_META.default;
      const strokeCol = rMeta.color || "#ffffff";
      const imgSrc = (typeof ZONE_MAP_IMGS !== "undefined" && ZONE_MAP_IMGS?.[zoneId]) ? ZONE_MAP_IMGS[zoneId] : "";
      const isModal = Boolean(opts?.isModal);
      const px = (x) => +(x * 3).toFixed(1);
      const py = (y) => +(y * 2).toFixed(1);
      const pts = (route.loop || []).map(([x, y]) => [px(x), py(y)]);
      const isClosed = route.closed !== false && pts.length >= 3;

      let pathD = "";
      if (pts.length >= 2) {
        pathD = pts.map(([x, y], i) => `${i === 0 ? "M" : "L"}${x},${y}`).join(" ");
        if (isClosed) {
          const first = pts[0], last = pts[pts.length - 1];
          if (Math.hypot(first[0] - last[0], first[1] - last[1]) > 1.5) pathD += " Z";
        }
      }

      // Compute clean directional chevrons along the route so travel direction is unmistakable
      const arrows = [];
      if (pts.length >= 2) {
        const segCount = isClosed ? pts.length : pts.length - 1;
        const stepEvery = segCount >= 9 ? 2 : 1;
        for (let i = 0; i < segCount; i += stepEvery) {
          const a = pts[i];
          const b = pts[(i + 1) % pts.length];
          const dx = b[0] - a[0], dy = b[1] - a[1];
          const len = Math.hypot(dx, dy);
          if (len < 16) continue;
          const mx = +((a[0] + b[0]) / 2).toFixed(1);
          const my = +((a[1] + b[1]) / 2).toFixed(1);
          const ang = (Math.atan2(dy, dx) * 180 / Math.PI).toFixed(1);
          arrows.push(`<polygon points="3.6,0 -2.6,-2.7 -1.2,0 -2.6,2.7" transform="translate(${mx},${my}) rotate(${ang})" fill="${strokeCol}" stroke="#09090d" stroke-width="1.2" stroke-linejoin="round" />`);
        }
      }

      const loopLine = pathD
        ? `<path d="${pathD}" fill="none" stroke="#09090d" stroke-opacity="0.88" stroke-width="4.2" stroke-linecap="round" stroke-linejoin="round" />
           <path d="${pathD}" fill="none" stroke="${strokeCol}" stroke-opacity="0.95" stroke-width="2" stroke-dasharray="${isClosed ? "5.5 3.5" : "none"}" stroke-linecap="round" stroke-linejoin="round" />
           ${arrows.join("")}`
        : "";

      const pinR = isModal ? 6.4 : 6.8;
      const spotSvgs = (route.spots || []).map(([x, y, label], idx) => {
        const cx = px(x), cy = py(y);
        const anchor = x > 74 ? "end" : (x < 26 ? "start" : "middle");
        const dy = y > 82 ? -9.5 : 13.5;
        const fillCol = idx === 0 ? "#22c55e" : strokeCol;
        const numCol = (idx === 0 || activeKey === "mining" || activeKey === "herbalism" || activeKey === "fishing" || activeKey === "skinning" || activeKey === "default") ? "#09090d" : "#ffffff";
        return `
          <circle cx="${cx}" cy="${cy}" r="${(pinR + 1.6).toFixed(1)}" fill="#09090d" fill-opacity="0.9" />
          <circle cx="${cx}" cy="${cy}" r="${pinR}" fill="${fillCol}" stroke="#ffffff" stroke-width="1.2" />
          <text x="${cx}" y="${(cy + 2.6).toFixed(1)}" text-anchor="middle" fill="${numCol}" font-size="7.8" font-weight="800" font-family="monospace">${idx + 1}</text>
          ${isModal ? `<text x="${cx}" y="${(cy + dy).toFixed(1)}" text-anchor="${anchor}" fill="#ffffff" font-size="7.8" font-weight="700" paint-order="stroke" stroke="#09090d" stroke-width="2.8">${esc(label)}</text>` : ""}
        `;
      }).join("");

      const wayCmds = [`# ${z.name} (${z.lvl}) · ${rMeta.label}`, ...(route.spots || []).map(([x, y, lbl]) => `/way ${x} ${y} ${lbl}`)].join("\n");
      const spotChips = (route.spots || []).map(([x, y, lbl, detail], idx) =>
        `<span title="${esc(detail || lbl)}" class="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-[var(--card)] border border-[var(--border)] text-[10.5px] font-mono tabular"><b class="${idx === 0 ? "text-[var(--success)]" : "text-[var(--primary)]"}">${idx + 1}.</b> ${esc(lbl)} <span class="opacity-65">(${x},${y})</span></span>`
      ).join("");

      return `
        <div class="atlas-map-wrap p-2.5 space-y-2">
          <div class="flex flex-wrap items-center justify-between gap-2 text-[11px]">
            <div class="flex flex-wrap items-center gap-1.5 font-semibold">
              <span class="text-[var(--foreground)] font-bold">${esc(z.name)}</span>
              <span class="px-1.5 py-0.5 rounded bg-[var(--card)] border border-[var(--border)] text-[10px] font-mono tabular text-[var(--muted-foreground)]">Nv. ${esc(z.lvl)}</span>
              <span class="px-1.5 py-0.5 rounded border text-[10px] font-semibold ${rMeta.pillCls}">${esc(rMeta.label)} · ${(route.spots || []).length} pts</span>
              <span class="px-1.5 py-0.5 rounded bg-[var(--content)] border border-[var(--border)] text-[10px] text-[var(--muted-foreground)]" title="Circuito estimado sobre mapa oficial; las apariciones reales de vetas o plantas dependen del respawn.">Circuito est.</span>
            </div>
            <button data-copy-way="${esc(wayCmds)}" class="px-2 py-0.5 rounded bg-[var(--card)] border border-[var(--border)] hover:border-[var(--primary)] text-[10.5px] font-semibold cursor-pointer transition">📋 Copiar /way TomTom</button>
          </div>
          <div class="real-map-frame">
            ${imgSrc ? `<img src="${esc(imgSrc)}" alt="Mapa oficial de ${esc(z.name)}" loading="lazy" class="w-full h-full object-cover block select-none" />` : ""}
            <svg viewBox="0 0 300 200" class="absolute inset-0 w-full h-full pointer-events-none select-none">
              ${loopLine}
              ${spotSvgs}
            </svg>
            ${!isModal ? `<button type="button" data-zoom-map="${esc(zoneId)}" data-zoom-type="${esc(activeKey)}" title="Ampliar mapa de ${esc(z.name)}" class="absolute top-2 right-2 px-2 py-1 rounded-md bg-[#0b0b10]/85 hover:bg-[var(--primary)] text-[#f2f2f7] hover:text-[var(--primary-foreground)] border border-white/20 text-[10.5px] font-semibold backdrop-blur-sm cursor-pointer transition">🔍 Ampliar</button>` : ""}
          </div>
          <div class="flex flex-wrap gap-1">${spotChips}</div>
          ${route.note ? `<div class="text-[11px] text-[var(--muted-foreground)] leading-snug"><b class="text-[var(--foreground)]">${isClosed ? "Circuito" : "Tramo"} (${esc(rMeta.label)}):</b> ${esc(route.note)}</div>` : ""}
        </div>
      `;
    }

export function openZoneMapModal(zoneId, gatherType = "default") {
      const z = ZONE_MAPS[zoneId];
      if (!z) return;
      hideHoverTip();
      const activeKey = z.routes?.[gatherType] ? gatherType : "default";
      const route = z.routes?.[activeKey] || z.routes?.default || { loop: [], spots: [], note: "" };
      const rMeta = ROUTE_STYLE_META[activeKey] || ROUTE_STYLE_META.default;
      const wayCmds = [`# ${z.name} (${z.lvl}) · ${rMeta.label}`, ...(route.spots || []).map(([x, y, lbl]) => `/way ${x} ${y} ${lbl}`)].join("\n");

      $("modal-header").innerHTML = `
        <div class="w-10 h-10 rounded-lg bg-[var(--content)] border border-[var(--border)] flex items-center justify-center text-lg shrink-0">🗺️</div>
        <div>
          <h3 id="modal-title" class="font-display text-base font-bold">${esc(z.name)} <span class="text-xs font-mono font-semibold text-[var(--muted-foreground)]">Nv. ${esc(z.lvl)}</span></h3>
          <p class="text-xs text-[var(--muted-foreground)]">${esc(z.continent)} · Circuito estimado (${esc(rMeta.label)}) sobre mapa oficial</p>
        </div>
      `;

      $("modal-body").innerHTML = `
        ${renderZoneMapSvg(zoneId, activeKey, { isModal: true })}
        <div class="bg-[var(--content)] border border-[var(--border)] rounded-lg p-3 space-y-2">
          <div class="flex items-center justify-between gap-2">
            <span class="font-bold">Puntos clave del circuito (coordenadas TomTom)</span>
            <button data-copy-way="${esc(wayCmds)}" class="px-2.5 py-1 rounded bg-[var(--card)] border border-[var(--border)] hover:border-[var(--primary)] font-semibold cursor-pointer">📋 Copiar todos los /way</button>
          </div>
          <div class="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
            ${(route.spots || []).map(([x, y, lbl, detail], idx) => `
              <div class="px-2.5 py-1.5 rounded bg-[var(--card)] border border-[var(--border)] space-y-0.5">
                <div class="flex items-center justify-between gap-2">
                  <span><b class="${idx === 0 ? "text-[var(--success)]" : "text-[var(--primary)]"}">${idx + 1}.</b> <b>${esc(lbl)}</b></span>
                  <code class="text-[11px] text-[var(--muted-foreground)] shrink-0">/way ${x} ${y}</code>
                </div>
                ${detail ? `<div class="text-[11px] text-[var(--muted-foreground)]">${esc(detail)}</div>` : ""}
              </div>
            `).join("")}
          </div>
        </div>
      `;

      wireZoneMapCopyButtons($("modal-body"));
      $("recipe-modal").classList.remove("hidden");
    }

export function wireZoneMapCopyButtons(container) {
      if (!container) return;
      container.querySelectorAll("button[data-copy-way]").forEach(btn => {
        btn.onclick = () => {
          const txt = btn.dataset.copyWay || "";
          if (typeof navigator !== "undefined" && navigator.clipboard?.writeText) {
            navigator.clipboard.writeText(txt).catch(() => {});
          }
          const prev = btn.textContent;
          btn.textContent = "✓ /way copiado";
          setTimeout(() => { btn.textContent = prev; }, 1600);
        };
      });
      container.querySelectorAll("button[data-zoom-map]").forEach(btn => {
        btn.onclick = () => openZoneMapModal(btn.dataset.zoomMap, btn.dataset.zoomType || "default");
      });
    }
