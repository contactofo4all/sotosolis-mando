/* Datos precargados: plantel de 53 jugadores, partido de ejemplo vs Yerber FC y contratácticas. */
import {applyRaw,parseRatings,parseStats,rowToPlayer} from './parsers.js';

/* ========== Datos precargados ========== */
const SEED=`1|Silviu Lung|989380|12522|29|71|7|9|9|2|3|2|10|2|3|5|1|10|9|53
2|Nechifor Șora|1280752|17207|31|69|8|7|9|7|4|3|1|7|10|10|1|10|9|67
3|Francisco Hernández|1365012|19831|30|70|7|7|8|10|6|8|1|5|10|8|3|10|9|73
4|Toby Van Bever|1119731|19924|29|71|9|8|8|8|3|2|1|6|10|9|2|10|9|66
5|Kaare Kandal|1209552|16126|28|72|7|9|8|8|3|0|2|8|9|10|1|10|9|65
6|Francesco Festuccia|1547013|19925|32|68|7|7|9|9|8|9|1|8|9|6|3|10|9|76
7|Carlos Alberto Fierro|1221770|15457|26|74|6|8|9|8|10|9|1|7|3|0|3|8|9|64
8|Ercole Mancini|1547013|21162|30|70|7|7|10|7|7|9|2|9|8|9|5|10|9|80
9|Edmund Lewicki|1291368|18137|30|70|6|7|9|8|10|4|1|8|8|2|1|10|9|64
11|Dobre Bran|1348581|17505|27|73|8|8|9|6|7|5|0|9|7|10|3|9|9|72
12|Angelino Bareyre|1154362|15959|30|70|7|7|8|8|6|1|0|6|9|9|2|10|9|63
13|Camron Rhodes|1393323|18137|31|69|7|8|7|7|10|9|2|8|6|3|5|10|9|72
14|Roy Walters|1326589|16327|25|75|10|8|8|9|8|3|1|9|4|8|1|7|9|69
15|Felipe Verdugo|1056957|13877|23|77|8|9|8|8|5|2|0|9|0|9|1|7|9|59
17|Amos Marchesani|1364927|19289|30|70|7|7|8|9|8|4|2|8|7|9|5|10|9|74
18|Edelmiro Ralondo|1431998|19060|30|70|7|7|9|8|8|4|2|7|10|6|3|10|9|71
20|Daniel Solis|1025275|13114|20|80|7|7|5|3|10|9|0|9|1|3|2|4|9|56
21|Paco Gorriti|567238|8025|20|80|8|7|3|3|1|3|1|0|9|7|1|4|9|43
24|Narciso Balmaceda|569766|7848|20|80|8|7|4|1|5|2|3|8|3|4|0|4|9|45
25|Tinguaro Romero|806199|10099|20|80|7|10|5|4|9|2|0|6|3|1|0|4|9|47
26|Alfredo Romeo|578023|6522|20|80|6|6|4|2|8|2|1|7|0|2|1|4|9|39
27|Jon-Ander Lizarzaburu|834174|8841|20|80|3|8|7|0|0|1|10|1|1|7|2|4|9|40
28|Pablo Pumarino|783618|8673|20|80|7|7|3|2|10|3|1|8|2|2|1|2|9|46
29|Matias Soto-Solis|779910|5325|19|81|3|9|3|1|2|0|9|2|2|0|1|3|9|32
30|Guido Soto|650655|9319|19|81|9|8|5|1|2|1|1|2|10|7|1|3|9|47
31|José Javier Isaguirre|550554|6587|19|81|8|8|3|1|1|0|1|5|8|3|2|3|9|40
33|Gerardo Chorroco|561508|4926|19|81|7|7|3|2|3|0|1|1|9|8|2|2|9|43
34|Martin Soto|436803|5551|19|81|6|8|2|3|3|1|2|5|6|6|2|3|9|44
35|Eduard Bakovic|310582|4982|19|81|7|6|3|4|1|1|2|3|5|5|1|3|9|38
36|Miguel Ángel Malbec|524265|6397|19|81|6|7|3|1|8|1|1|6|2|0|1|3|9|36
44|Victor Soto-Solis|446915|0|18|82|6|7|3|1|0|2|0|1|8|8|3|2|9|39
45|Roque Larraguibel|245196|0|18|82|6|6|3|2|2|1|1|1|7|4|2|2|9|35
46|Moisés Flechart|315469|0|17|83|5|4|1|2|2|0|1|2|8|3|1|1|9|29
47|Rufino Chao|88051|0|16|84|3|4|1|1|0|2|0|2|4|1|1|0|9|19
48|Constancio Unger|208122|0|17|83|4|5|3|1|4|2|1|1|5|3|0|1|9|29
49|Pau Lagos|51061|0|16|84|3|1|1|1|1|0|2|2|3|1|3|0|7|18
60|Valentino Boonen|297269|0|18|82|5|5|1|3|2|1|2|6|4|4|2|2|9|35
61|Patricio Solís|286484|0|18|82|6|6|3|2|0|1|1|4|6|2|2|2|9|33
62|Valiente Dávila|248145|0|18|82|8|6|2|2|0|1|1|5|1|6|2|2|9|34
63|Siluna Urtaza|122682|0|17|83|4|3|2|1|1|1|1|4|2|5|2|1|9|26
64|Fabricio Manzano|198179|0|17|83|3|3|2|2|0|1|2|6|2|4|0|1|9|25
65|Zacarías Otava|42972|0|16|84|1|3|2|3|3|1|1|1|1|2|1|0|8|19
66|Adrián Vila|34715|0|16|84|2|3|1|1|0|1|1|2|1|4|2|0|9|18
67|Oliverio Ponce|227502|0|16|84|3|3|1|0|2|1|0|4|6|1|2|0|9|23
90|Pablo Soto-Solis|251684|0|18|82|6|6|1|3|5|1|1|5|1|0|2|2|9|31
91|Bernardino Toledo|171637|0|17|83|3|5|2|2|4|4|0|4|1|2|1|1|9|28
92|Txomin Oñederra|120323|0|17|83|3|3|3|1|4|2|1|3|1|4|2|1|9|27
93|Jonatán Olmos|100100|0|17|83|5|4|3|3|4|1|1|3|1|1|2|1|9|28
94|Washington Byers|66733|0|16|84|3|3|1|2|2|3|2|0|3|1|1|0|9|21
95|Enzo Puerta|132119|0|16|84|3|5|1|3|4|2|2|2|1|2|3|0|9|28
110|Narciso De Rurange|420625|0|18|82|2|6|3|4|1|1|6|2|1|1|0|2|9|27
111|Ismael Nazario Naranjo|365941|0|17|83|1|7|0|2|0|1|6|1|1|3|1|1|9|23
113|Abel Marre|68756|0|16|84|0|4|1|2|3|1|3|1|0|2|1|0|7|18`;

const SEED_MATCH=`1|T. Donovan|Ar|92'|0|0|0|0%|0|0%|0|11|5|6|45%|44.93|0|0|0|0|0%|03:31|16%|2.23|0.16|4.61|23.03|0|0|0|0|0|16
2|H. Tunström|De|92'|0|0|0|0%|0|0%|0|13|7|6|53%|19.12|8|5|2|3|40%|01:31|7%|12.30|0.26|16.88|24.77|0|1|0|0|0|0
3|T. Padilla|De|92'|0|0|0|0%|0|0%|0|15|9|6|60%|16.89|4|11|6|5|54%|00:07|0%|10.89|0.01|10.10|24.18|0|1|0|0|0|0
6|D. Limanowski|De|92'|0|0|0|0%|0|0%|0|3|3|0|100%|21.95|1|0|0|0|0%|00:19|1%|12.13|0.06|20.78|24.95|0|0|0|0|0|0
4|A. Liberko|De|92'|0|0|0|0%|0|0%|0|11|11|0|100%|14.82|5|23|9|14|39%|02:18|10%|12.39|0.42|18.25|24.16|0|0|0|0|0|0
5|梅霖德|Me|92'|0|1|0|0%|0|0%|0|12|12|0|100%|16.51|8|4|2|2|50%|01:19|6%|11.46|0.26|19.43|24.55|0|0|0|0|0|0
14|W. Kaczeniak|Me|92'|0|0|0|0%|0|0%|0|10|8|2|80%|12.77|1|1|0|1|0%|02:23|11%|10.36|0.42|17.86|24.72|0|0|0|0|0|0
15|G. Wieczorek|Me|92'|0|0|2|0%|2|100%|0|11|5|6|45%|11.30|4|5|1|4|20%|02:24|11%|11.24|0.45|18.79|25.00|0|0|0|0|0|0
11|G. Ispir|Me|92'|1|0|7|14%|7|100%|0|10|7|3|70%|9.50|3|4|1|3|25%|03:47|17%|10.50|0.72|19.15|24.75|0|0|0|0|0|0
19|E. Akdurmuş|At|92'|0|0|3|0%|2|66%|0|4|1|3|25%|17.97|2|1|0|1|0%|02:21|11%|9.20|0.48|20.30|24.32|0|0|0|0|0|0
18|R. Houseman|At|92'|0|0|2|0%|2|100%|0|6|5|1|83%|14.83|0|0|0|0|0%|01:16|5%|10.34|0.22|17.75|24.13|0|0|0|0|0|0
Equipo|Yerber FC|||1|1|14|7%|13|92%|0|106|73|33|68%||36|54|21|33|38%|21:21||113.06|3.47|||0|2|0|0|0|16
1|S. Lung|Ar|92'|0|0|0|0%|0|0%|0|10|9|1|90%|37.51|0|0|0|0|0%|03:01|13%|1.35|0.09|3.15|23.54|0|0|0|0|0|13
2|N. Șora|De|92'|0|0|1|0%|1|100%|0|5|5|0|100%|32.10|0|3|2|1|66%|01:17|5%|11.05|0.29|22.66|24.80|0|0|0|0|0|0
4|T. Van Bever|De|92'|0|0|0|0%|0|0%|0|5|3|2|60%|8.73|2|5|2|3|40%|00:58|4%|9.36|0.20|20.86|24.89|0|0|0|0|0|0
3|F. Hernández|De|92'|0|1|0|0%|0|0%|0|18|15|3|83%|30.98|8|12|7|5|58%|00:15|1%|9.04|0.02|8.15|24.41|0|0|0|0|0|0
5|K. Kandal|De|92'|0|0|1|0%|0|0%|0|6|5|1|83%|29.52|3|6|2|4|33%|00:05|0%|9.91|0.01|18.42|24.38|0|0|0|0|0|0
8|E. Mancini|Me|92'|0|0|1|0%|1|100%|0|28|14|14|50%|28.16|11|9|8|1|88%|00:47|3%|11.14|0.07|8.78|24.61|3|1|0|0|0|0
17|A. Marchesani|Me|82'|0|0|0|0%|0|0%|0|12|10|2|83%|21.35|6|2|1|1|50%|01:55|8%|9.52|0.31|16.20|24.66|0|0|0|0|0|0
6|F. Festuccia|Me|82'|0|0|0|0%|0|0%|0|7|6|1|85%|10.05|0|4|3|1|75%|00:27|2%|9.38|0.05|11.16|24.44|0|0|0|0|0|0
13|C. Rhodes|At|92'|0|0|8|0%|8|100%|0|5|2|3|40%|30.61|1|1|0|1|0%|01:59|8%|10.78|0.32|16.45|24.05|0|0|0|0|0|0
7|C. Alberto Fierro|At|92'|2|0|7|28%|7|100%|0|6|5|1|83%|13.33|1|3|1|2|33%|02:23|10%|11.46|0.37|15.38|23.45|0|0|0|0|0|0
11|D. Bran|At|92'|0|1|0|0%|0|0%|0|24|15|9|62%|25.01|0|1|0|1|0%|08:51|39%|11.20|1.51|17.07|23.65|0|0|0|0|0|0
9|E. Lewicki|Me|9'|0|0|1|0%|1|100%|0|0|0|0|0%|0.00|1|1|1|0|100%|00:16|1%|1.23|0.06|22.70|27.90|0|0|0|0|0|0
14|R. Walters|Me|9'|0|0|0|0%|0|0%|0|0|0|0|0%|0.00|0|0|0|0|0%|00:00|0%|1.15|0.00|0.00|29.53|0|0|0|0|0|0
Equipo|SOTOSOLIS F.C|||2|2|19|10%|18|94%|0|126|89|37|70%||33|47|27|20|57%|22:18||87.67|2.96|||3|1|0|0|0|13`;
const SEED_RATINGS=`S. Lung|10.56
N. Șora|5.04
T. Van Bever|4.34
F. Hernández|6.72
K. Kandal|4.55
E. Mancini|7.67
A. Marchesani|7.30
F. Festuccia|6.04
C. Rhodes|5.69
C. Alberto Fierro|12.32
D. Bran|5.26
E. Lewicki|2.16
E. Ralondo|0.00
T. Donovan|7.19
H. Tunström|3.27
T. Padilla|3.55
D. Limanowski|1.80
A. Liberko|2.64
梅霖德|7.71
W. Kaczeniak|5.03
G. Wieczorek|4.00
G. Ispir|8.26
E. Akdurmuş|3.15
R. Houseman|5.40`;

const SEED_RAW={
hx:`<?xml version="1.0" ?>
<SoccerTactics>
	<Team tactics="null" playstyle="null" aggression="null" />
	<Pos pos="goalie" pid="221844537" x="103" y="315" x1="103" y1="315" x2="103" y2="315" pt="15" fk="15" />
	<Pos pos="normal" pid="222803686" x="63" y="151" x1="63" y1="151" x2="63" y2="151" pt="1" fk="1" />
	<Pos pos="normal" pid="223618468" x="173" y="230" x1="173" y1="230" x2="173" y2="230" pt="1" fk="1" />
	<Pos pos="normal" pid="223738311" x="127" y="237" x1="127" y1="237" x2="127" y2="237" pt="1" fk="1" />
	<Pos pos="normal" pid="224247383" x="36" y="227" x1="36" y1="227" x2="36" y2="227" pt="1" fk="1" />
	<Pos pos="normal" pid="224474110" x="125" y="84" x1="125" y1="84" x2="125" y2="84" pt="1" fk="1" />
	<Pos pos="normal" pid="224518201" x="105" y="128" x1="105" y1="128" x2="105" y2="128" pt="1" fk="1" />
	<Pos pos="normal" pid="224519471" x="146" y="152" x1="146" y1="152" x2="146" y2="152" pt="1" fk="1" />
	<Pos pos="normal" pid="224556519" x="105" y="190" x1="105" y1="190" x2="105" y2="190" pt="1" fk="1" />
	<Pos pos="normal" pid="224672908" x="81" y="238" x1="81" y1="238" x2="81" y2="238" pt="1" fk="1" />
	<Pos pos="normal" pid="225272786" x="84" y="63" x1="84" y1="63" x2="84" y2="63" pt="1" fk="1" />
</SoccerTactics>`,
ax:`<?xml version="1.0" ?>
<SoccerTactics>
	<Team tactics="null" playstyle="null" aggression="null" />
	<Pos pos="goalie" pid="221844537" x="103" y="315" x1="103" y1="315" x2="103" y2="315" pt="15" fk="15" />
	<Pos pos="normal" pid="222803686" x="84" y="80" x1="84" y1="80" x2="84" y2="80" pt="1" fk="1" />
	<Pos pos="normal" pid="223618468" x="104" y="137" x1="104" y1="137" x2="104" y2="137" pt="1" fk="1" />
	<Pos pos="normal" pid="223738311" x="103" y="185" x1="103" y1="185" x2="103" y2="185" pt="1" fk="1" />
	<Pos pos="normal" pid="224247383" x="127" y="225" x1="127" y1="225" x2="127" y2="225" pt="1" fk="1" />
	<Pos pos="normal" pid="224474110" x="131" y="63" x1="131" y1="63" x2="131" y2="63" pt="1" fk="1" />
	<Pos pos="normal" pid="224518201" x="151" y="185" x1="151" y1="185" x2="151" y2="185" pt="1" fk="1" />
	<Pos pos="normal" pid="224519471" x="33" y="225" x1="33" y1="225" x2="33" y2="225" pt="1" fk="1" />
	<Pos pos="normal" pid="224556519" x="80" y="225" x1="80" y1="225" x2="80" y2="225" pt="1" fk="1" />
	<Pos pos="normal" pid="224672908" x="196" y="63" x1="196" y1="63" x2="196" y2="63" pt="1" fk="1" />
	<Pos pos="normal" pid="225272786" x="174" y="225" x1="174" y1="225" x2="174" y2="225" pt="1" fk="1" />
</SoccerTactics>`,
he:`null null null
7' Tomas Donovan(1) Save
16' Tomas Donovan(1) Save
17' Tomas Donovan(1) Save
22' Gheorghe Ispir(11) Goal
25' Tomas Donovan(1) Save
35' Tomas Donovan(1) Save
42' Tomas Donovan(1) Save
52' Tomas Donovan(1) Save
53' Ergincan Akdurmuş(19) Miss
57' Tomas Donovan(1) Save
74' Tomas Donovan(1) Save
77' Tomas Donovan(1) Save
79' Tomas Donovan(1) Save
82' Tomas Donovan(1) Save
83' Tomas Donovan(1) Save
84' Tomas Donovan(1) Save
86' Tomas Donovan(1) Save
88' Tomas Donovan(1) Save`,
ae:`null null null
4' Silviu Lung(1) Save
8' Kaare Kandal(5) Miss
10' Silviu Lung(1) Save
15' Silviu Lung(1) Save
20' Silviu Lung(1) Save
21' Silviu Lung(1) Save
22' Silviu Lung(1) Save
22' Silviu Lung(1) Save
28' Carlos Alberto Fierro(7) Goal
43' Silviu Lung(1) Save
58' Silviu Lung(1) Save
62' Silviu Lung(1) Save
64' Silviu Lung(1) Save
70' Silviu Lung(1) Save
80' Silviu Lung(1) Save
86' Edmund Lewicki(9)↑ Amos Marchesani(17)↓
preset60'[null null]
86' Roy Walters(14)↑ Francesco Festuccia(6)↓
preset60'[null null]
92' Carlos Alberto Fierro(7) Goal`};
const seedPlayers=()=>SEED.trim().split('\n').map(l=>{const f=l.split('|');return rowToPlayer(f[0],f[1],f[2],f[3],f.slice(4).map(Number))});
function seedAnalysis(){
 const teams=parseStats(SEED_MATCH);
 teams[0].sum={value:13738182,age:26.4,fouls:2,corners:0,sog:13,poss:48};
 teams[1].sum={value:14387054,age:29.4,fouls:1,corners:3,sog:18,poss:52};
 const an={id:'seed-yerber',date:'2026-12-21',comp:'Liga',teams,mine:1,ratings:parseRatings(SEED_RATINGS),xml:null,seed:true};applyRaw(an,SEED_RAW);return an;
}
/* Contratácticas: o = rival (gris), x = mi equipo (verde). Coordenadas en media cancha 0–100. */
const CT_ATT=[
 {t:'Rival 3 atrás + 2 contenciones',a:'Atacar con 1 extremo izquierdo abierto + 2 delanteros centro/izquierda.',p:[['x',7,24],['x',39,24],['o',29,30],['o',50,30],['x',62,28],['o',72,30],['o',39,50],['o',61,50]]},
 {t:'Rival 4 en línea + 2 contenciones',a:'Atacar en rombo de 4 por el centro (1 punta + 2 MP + 1 enganche detrás).',p:[['o',19,30],['o',40,30],['o',61,30],['o',80,30],['o',40,50],['o',61,50],['x',50,25],['x',40,40],['x',61,40],['x',50,55]]},
 {t:'Rival 3 atrás + 3 contenciones',a:'Atacar con 1 extremo izquierdo abierto + 2 delanteros.',p:[['x',6,24],['x',38,24],['o',28,30],['o',49,30],['x',60,28],['o',71,30],['o',28,50],['o',49,50],['o',71,50]]},
 {t:'Rival 4 atrás + 3 medios',a:'Atacar en cuadrado de 4 cargado al centro-derecha (2 puntas + 2 MP detrás).',p:[['o',21,31],['o',40,31],['o',61,31],['o',81,31],['x',50,27],['x',71,27],['x',42,42],['x',62,42],['o',29,51],['o',50,51],['o',72,51]]},
 {t:'Rival 3 atrás + 1 contención central + 2 abiertos retrasados',a:'Atacar con 1 extremo izquierdo abierto + 2 delanteros.',p:[['x',7,25],['x',39,25],['o',29,31],['o',50,31],['x',61,29],['o',71,31],['o',50,49],['o',31,59],['o',69,59]]},
 {t:'Rival 5 atrás + 2 contenciones',a:'Atacar en triángulo invertido por el centro (2 puntas + 1 MP detrás).',p:[['o',9,31],['o',28,31],['o',49,31],['o',71,31],['o',91,31],['x',38,27],['x',60,27],['x',49,41],['o',40,48],['o',61,48]]},
 {t:'Rival 3 centrales + 1 lateral izquierdo adelantado + 2 contenciones',a:'Atacar con 1 extremo derecho abierto + 2 delanteros.',p:[['o',11,44],['o',29,31],['o',50,31],['o',72,31],['x',39,29],['x',61,25],['x',93,25],['o',39,52],['o',61,52]]},
 {t:'Rival 3 atrás + 2 contenciones + 1 volante retrasado central',a:'Atacar con 1 extremo derecho abierto + 2 delanteros.',p:[['o',29,31],['o',50,31],['o',71,31],['x',39,29],['x',61,25],['x',93,25],['o',39,52],['o',61,52],['o',50,68]]},
 {t:'Rival 4 atrás + 1 contención + 2 abiertos retrasados',a:'Atacar en triángulo (1 punta + 2 MP).',p:[['o',19,31],['o',40,31],['o',61,31],['o',79,31],['x',49,26],['x',41,41],['x',62,41],['o',49,51],['o',30,59],['o',68,59]]}
];
const CT_DEF=[
 {t:'Rival en pirámide de pases cortos (1 MP + 2 DC)',a:'Defender 3-2-1.',p:[['x',50,44],['o',49,53],['x',39,64],['x',61,64],['o',39,71],['o',60,71],['x',30,78],['x',50,78],['x',72,78]]},
 {t:'Rival en triángulo invertido (2 MP + 1 DC)',a:'Defender 3-2-1.',p:[['x',50,46],['o',40,53],['o',61,53],['x',39,65],['x',61,65],['o',50,71],['x',30,79],['x',50,79],['x',71,79]]},
 {t:'Rival en cuadrado (2 puntas + 2 enganches)',a:'Defender 3-2-2.',p:[['x',38,46],['x',60,46],['o',38,52],['o',60,52],['x',38,64],['x',60,64],['o',38,71],['o',60,71],['x',30,78],['x',49,78],['x',71,78]]},
 {t:'Rival en triángulo cargado a la izquierda (2 puntas + 1 MP)',a:'Defender 3-3 en línea / escalonado.',p:[['o',33,53],['x',30,62],['x',50,62],['x',72,62],['o',23,71],['o',44,71],['x',30,79],['x',50,79],['x',72,79]]},
 {t:'Rival con 2 atacantes de pases cortos por izquierda-centro',a:'Defender 3-2-1.',p:[['x',50,47],['o',39,55],['x',38,67],['x',60,67],['o',49,72],['x',30,82],['x',50,82],['x',71,82]]},
 {t:'Rival con 2 atacantes de pases cortos por derecha-centro',a:'Defender 3-2-1.',p:[['x',49,45],['o',49,55],['x',38,65],['x',60,65],['o',60,72],['x',30,80],['x',49,80],['x',71,80]]},
 {t:'Rival con 1 extremo derecho + 2 delanteros',a:'Defender 5-2.',p:[['x',41,56],['x',63,56],['o',38,63],['o',64,68],['o',91,67],['x',9,75],['x',29,75],['x',50,75],['x',72,75],['x',92,75]]},
 {t:'Rival con 1 extremo derecho + 1 DC derecho + 1 punta izquierda-centro',a:'Defender 4-3.',p:[['x',28,54],['x',52,53],['x',73,53],['o',83,52],['o',40,65],['o',91,70],['x',18,74],['x',40,74],['x',62,74],['x',83,74]]},
 {t:'Rival con 1 extremo/punta derecha + 1 punta centro-izquierda',a:'Defender 3-3 cubriendo la banda derecha.',p:[['x',38,57],['x',60,57],['x',88,56],['o',41,65],['o',91,70],['x',30,72],['x',49,72],['x',71,72]]}
];

/* Tácticas del usuario exportadas desde ManagerZone («Importar / Exportar táctica»), entregadas por él (dic. 2026).
   Se precargan en «Mis tácticas» (ver cargar() en almacen.js); una táctica que el usuario borre no vuelve. */
const TACTICAS_INICIALES=[
 {name:'PANAL',xml:`<?xml version="1.0" ?>
<SoccerTactics>
	<Team tactics="shortpass" playstyle="offensive" aggression="normal" captain="223618468" />
	<Pos pos="normal" pid="223618468" x="108" y="63" x1="84" y1="80" x2="113" y2="63" pt="1" fk="3" />
	<Pos pos="normal" pid="228445338" x="103" y="146" x1="104" y1="137" x2="127" y2="186" pt="2" fk="1" />
	<Pos pos="goalie" pid="225272786" x="103" y="315" x1="103" y1="315" x2="103" y2="315" pt="3" fk="4" />
	<Pos pos="normal" pid="223738311" x="62" y="172" x1="103" y1="185" x2="80" y2="186" pt="4" fk="2" />
	<Pos pos="normal" pid="221844537" x="144" y="172" x1="196" y1="63" x2="56" y2="226" pt="5" fk="5" />
	<Pos pos="normal" pid="222803686" x="62" y="219" x1="80" y1="225" x2="197" y2="214" pt="6" fk="6" />
	<Sub pos="sub" pid="224519471" x="228" y="186" x1="228" y1="186" x2="228" y2="186" pt="7" fk="7" />
	<Pos pos="normal" pid="232943988" x="81" y="105" x1="131" y1="63" x2="88" y2="102" pt="8" fk="8" />
	<Sub pos="sub" pid="227133772" x="228" y="163" x1="228" y1="163" x2="228" y2="163" pt="9" fk="9" />
	<Sub pos="sub" pid="224247383" x="228" y="140" x1="228" y1="140" x2="228" y2="140" pt="10" fk="10" />
	<Pos pos="normal" pid="224556519" x="127" y="106" x1="151" y1="185" x2="103" y2="146" pt="11" fk="11" />
	<Pos pos="normal" pid="224474110" x="144" y="219" x1="127" y1="225" x2="103" y2="226" pt="12" fk="12" />
	<Pos pos="normal" pid="225851622" x="103" y="193" x1="33" y1="225" x2="150" y2="226" pt="13" fk="13" />
	<Sub pos="sub" pid="224518201" x="228" y="209" x1="228" y1="209" x2="228" y2="209" pt="14" fk="14" />
	<Pos pos="normal" pid="224672908" x="103" y="240" x1="174" y1="225" x2="9" y2="214" pt="15" fk="15" />
	<TacticRule name="45 perdiendo PASAMOS A MATANZA" check_time="true" time="45" check_goal_condition="true" goal_condition="down_by_at_least" goals="1" check_player_event="false" player_event_player_type="anyone" player_event="receives_yellow" out_player="no_change" in_player_id="NULL" tactics="shortpass" playstyle="offensive" aggression="normal" formation="2" />
	<TacticRule name="perdiendo x3 pasamos a MATANZA" check_time="false" time="5" check_goal_condition="true" goal_condition="down_by_at_least" goals="3" check_player_event="false" player_event_player_type="anyone" player_event="receives_yellow" out_player="no_change" in_player_id="NULL" tactics="shortpass" playstyle="offensive" aggression="normal" formation="2" />
	<TacticRule name="55 DEF X DEF" check_time="true" time="55" check_goal_condition="false" goal_condition="tie" goals="1" check_player_event="false" player_event_player_type="anyone" player_event="receives_yellow" out_player="222803686" in_player_id="224247383" tactics="no_change" playstyle="no_change" aggression="no_change" formation="no_change" />
	<TacticRule name="55 MCD X MCD" check_time="true" time="55" check_goal_condition="false" goal_condition="tie" goals="1" check_player_event="false" player_event_player_type="anyone" player_event="receives_yellow" out_player="223738311" in_player_id="224518201" tactics="no_change" playstyle="no_change" aggression="no_change" formation="no_change" />
	<TacticRule name="ALT 2" check_time="true" time="65" check_goal_condition="true" goal_condition="down_by_at_least" goals="1" check_player_event="false" player_event_player_type="anyone" player_event="receives_yellow" out_player="221844537" in_player_id="227133772" tactics="wings" playstyle="offensive" aggression="aggressive" formation="1" />
</SoccerTactics>`},
 {name:'5-3-2',xml:`<?xml version="1.0" ?>
<SoccerTactics>
	<Team tactics="wings" playstyle="offensive" aggression="normal" captain="223618468" />
	<Pos pos="normal" pid="223618468" x="88" y="80" x1="84" y1="80" x2="120" y2="80" pt="1" fk="4" />
	<Sub pos="sub" pid="232943988" x="228" y="186" x1="228" y1="186" x2="228" y2="186" pt="2" fk="12" />
	<Pos pos="normal" pid="224518201" x="129" y="186" x1="104" y1="137" x2="79" y2="186" pt="3" fk="1" />
	<Sub pos="sub" pid="221844537" x="228" y="140" x1="228" y1="140" x2="228" y2="140" pt="4" fk="3" />
	<Pos pos="normal" pid="222803686" x="12" y="216" x1="174" y1="225" x2="196" y2="216" pt="5" fk="5" />
	<Pos pos="normal" pid="224247383" x="57" y="226" x1="80" y1="225" x2="151" y2="226" pt="6" fk="6" />
	<Pos pos="normal" pid="227133772" x="175" y="114" x1="196" y1="63" x2="33" y2="114" pt="7" fk="7" />
	<Pos pos="normal" pid="223738311" x="197" y="69" x1="127" y1="63" x2="11" y2="69" pt="8" fk="2" />
	<Pos pos="normal" pid="224672908" x="151" y="227" x1="103" y1="185" x2="57" y2="227" pt="9" fk="8" />
	<Pos pos="normal" pid="225851622" x="82" y="187" x1="151" y1="185" x2="126" y2="187" pt="10" fk="9" />
	<Pos pos="normal" pid="224474110" x="104" y="228" x1="127" y1="225" x2="104" y2="228" pt="11" fk="10" />
	<Pos pos="goalie" pid="225272786" x="103" y="315" x1="103" y1="315" x2="103" y2="315" pt="12" fk="11" />
	<Sub pos="sub" pid="228445338" x="228" y="209" x1="228" y1="209" x2="228" y2="209" pt="13" fk="13" />
	<Pos pos="normal" pid="234659128" x="196" y="216" x1="33" y1="225" x2="12" y2="216" pt="14" fk="14" />
	<Sub pos="subgoalie" pid="234724333" x="228" y="117" x1="228" y1="117" x2="228" y2="117" pt="15" fk="15" />
	<Sub pos="sub" pid="224519471" x="228" y="163" x1="228" y1="163" x2="228" y2="163" pt="16" fk="16" />
	<TacticRule name="60 PERDIENDO X 2 PASAMOS A SUECA" check_time="true" time="60" check_goal_condition="true" goal_condition="down_by_at_least" goals="2" check_player_event="false" player_event_player_type="anyone" player_event="receives_yellow" out_player="no_change" in_player_id="NULL" tactics="wings" playstyle="offensive" aggression="normal" formation="1" />
	<TacticRule name="60 DEF X DEF" check_time="true" time="60" check_goal_condition="false" goal_condition="tie" goals="1" check_player_event="false" player_event_player_type="anyone" player_event="receives_yellow" out_player="224247383" in_player_id="221844537" tactics="no_change" playstyle="no_change" aggression="no_change" formation="no_change" />
	<TacticRule name="60 DEL CAB X DEL CAB" check_time="true" time="60" check_goal_condition="false" goal_condition="tie" goals="1" check_player_event="false" player_event_player_type="anyone" player_event="receives_yellow" out_player="223618468" in_player_id="232943988" tactics="no_change" playstyle="no_change" aggression="no_change" formation="no_change" />
	<TacticRule name="PERDIENDO X 2 PASAMOS A ALTERNATIVA 1" check_time="false" time="5" check_goal_condition="true" goal_condition="down_by_at_least" goals="2" check_player_event="false" player_event_player_type="anyone" player_event="receives_yellow" out_player="no_change" in_player_id="NULL" tactics="wings" playstyle="normal" aggression="normal" formation="1" />
	<TacticRule name="45 EMPATE PASAMOS A SUECA" check_time="true" time="50" check_goal_condition="true" goal_condition="tie" goals="1" check_player_event="false" player_event_player_type="anyone" player_event="receives_yellow" out_player="no_change" in_player_id="NULL" tactics="wings" playstyle="offensive" aggression="normal" formation="1" />
	<TacticRule name="Regla táctica" check_time="true" time="45" check_goal_condition="true" goal_condition="ahead_by_at_least" goals="1" check_player_event="false" player_event_player_type="anyone" player_event="receives_yellow" out_player="no_change" in_player_id="NULL" tactics="no_change" playstyle="no_change" aggression="no_change" formation="2" />
</SoccerTactics>`},
 {name:'CABILDO',xml:`<?xml version="1.0" ?>
<SoccerTactics>
	<Team tactics="shortpass" playstyle="normal" aggression="normal" captain="223618468" />
	<Pos pos="normal" pid="223618468" x="108" y="81" x1="84" y1="80" x2="103" y2="63" pt="1" fk="4" />
	<Sub pos="sub" pid="232943988" x="228" y="186" x1="228" y1="186" x2="228" y2="186" pt="2" fk="8" />
	<Pos pos="normal" pid="228445338" x="81" y="131" x1="131" y1="63" x2="137" y2="94" pt="3" fk="11" />
	<Pos pos="normal" pid="224519471" x="150" y="226" x1="151" y1="185" x2="200" y2="223" pt="4" fk="5" />
	<Pos pos="goalie" pid="225272786" x="103" y="315" x1="103" y1="315" x2="103" y2="315" pt="5" fk="6" />
	<Pos pos="normal" pid="234659128" x="54" y="224" x1="127" y1="225" x2="151" y2="225" pt="6" fk="3" />
	<Pos pos="normal" pid="222803686" x="200" y="215" x1="33" y1="225" x2="9" y2="222" pt="7" fk="7" />
	<Pos pos="normal" pid="223738311" x="128" y="131" x1="103" y1="138" x2="103" y2="127" pt="8" fk="2" />
	<Sub pos="sub" pid="224518201" x="228" y="140" x1="228" y1="140" x2="228" y2="140" pt="9" fk="1" />
	<Sub pos="sub" pid="227133772" x="228" y="209" x1="228" y1="209" x2="228" y2="209" pt="10" fk="9" />
	<Pos pos="normal" pid="221844537" x="80" y="186" x1="196" y1="63" x2="129" y2="184" pt="11" fk="10" />
	<Sub pos="sub" pid="224247383" x="228" y="163" x1="228" y1="163" x2="228" y2="163" pt="12" fk="12" />
	<Pos pos="normal" pid="224474110" x="103" y="227" x1="174" y1="225" x2="103" y2="226" pt="13" fk="13" />
	<Pos pos="normal" pid="225851622" x="127" y="186" x1="103" y1="185" x2="81" y2="184" pt="14" fk="14" />
	<Sub pos="subgoalie" pid="234724333" x="228" y="117" x1="228" y1="117" x2="228" y2="117" pt="15" fk="15" />
	<Pos pos="normal" pid="224672908" x="9" y="214" x1="80" y1="225" x2="56" y2="225" pt="16" fk="16" />
	<TacticRule name="EXT 50 PERDIENDO X 2" check_time="true" time="50" check_goal_condition="true" goal_condition="down_by_at_least" goals="2" check_player_event="false" player_event_player_type="anyone" player_event="receives_yellow" out_player="221844537" in_player_id="227133772" tactics="wings" playstyle="offensive" aggression="normal" formation="1" />
	<TacticRule name="DEL X DEL" check_time="true" time="70" check_goal_condition="false" goal_condition="tie" goals="1" check_player_event="false" player_event_player_type="anyone" player_event="receives_yellow" out_player="223618468" in_player_id="232943988" tactics="no_change" playstyle="no_change" aggression="no_change" formation="no_change" />
	<TacticRule name="MIN 80 OF AGRESIVO SI VAMOS PERDIENDO" check_time="true" time="80" check_goal_condition="true" goal_condition="down_by_at_least" goals="1" check_player_event="false" player_event_player_type="anyone" player_event="receives_yellow" out_player="no_change" in_player_id="NULL" tactics="no_change" playstyle="offensive" aggression="aggressive" formation="no_change" />
	<TacticRule name="DEF LESIONADO" check_time="false" time="5" check_goal_condition="false" goal_condition="tie" goals="1" check_player_event="true" player_event_player_type="defender" player_event="injured" out_player="player_event_player" in_player_id="227133772" tactics="no_change" playstyle="no_change" aggression="no_change" formation="no_change" />
	<TacticRule name="DEL LESIONADO" check_time="false" time="5" check_goal_condition="false" goal_condition="tie" goals="1" check_player_event="true" player_event_player_type="attacker" player_event="injured" out_player="player_event_player" in_player_id="232943988" tactics="no_change" playstyle="no_change" aggression="no_change" formation="no_change" />
	<TacticRule name="Regla táctica" check_time="false" time="5" check_goal_condition="true" goal_condition="down_by_at_least" goals="3" check_player_event="false" player_event_player_type="anyone" player_event="receives_yellow" out_player="no_change" in_player_id="NULL" tactics="wings" playstyle="offensive" aggression="aggressive" formation="1" />
</SoccerTactics>`},
 {name:'SUECA',xml:`<?xml version="1.0" ?>
<SoccerTactics>
	<Team tactics="wings" playstyle="offensive" aggression="normal" captain="223618468" />
	<Pos pos="normal" pid="223618468" x="84" y="80" x1="113" y1="63" x2="122" y2="80" pt="1" fk="4" />
	<Pos pos="normal" pid="221844537" x="104" y="137" x1="80" y1="186" x2="104" y2="137" pt="2" fk="3" />
	<Pos pos="normal" pid="223738311" x="151" y="185" x1="150" y1="226" x2="56" y2="185" pt="3" fk="2" />
	<Pos pos="normal" pid="232943988" x="131" y="63" x1="88" y1="102" x2="69" y2="63" pt="4" fk="9" />
	<Pos pos="normal" pid="227133772" x="196" y="63" x1="103" y1="146" x2="12" y2="63" pt="5" fk="8" />
	<Sub pos="sub" pid="224519471" x="228" y="140" x1="228" y1="140" x2="228" y2="140" pt="6" fk="5" />
	<Pos pos="goalie" pid="225272786" x="103" y="315" x1="103" y1="315" x2="103" y2="315" pt="7" fk="6" />
	<Pos pos="normal" pid="222803686" x="174" y="225" x1="56" y1="226" x2="33" y2="225" pt="8" fk="7" />
	<Pos pos="normal" pid="224518201" x="103" y="185" x1="127" y1="186" x2="103" y2="185" pt="9" fk="1" />
	<Pos pos="normal" pid="224474110" x="80" y="225" x1="103" y1="226" x2="127" y2="225" pt="10" fk="10" />
	<Sub pos="sub" pid="224247383" x="228" y="163" x1="228" y1="163" x2="228" y2="163" pt="11" fk="11" />
	<Sub pos="sub" pid="224556519" x="228" y="186" x1="228" y1="186" x2="228" y2="186" pt="12" fk="12" />
	<Sub pos="sub" pid="228445338" x="228" y="209" x1="228" y1="209" x2="228" y2="209" pt="13" fk="13" />
	<Pos pos="normal" pid="225851622" x="127" y="225" x1="197" y1="214" x2="174" y2="225" pt="14" fk="14" />
	<Pos pos="normal" pid="224672908" x="33" y="225" x1="9" y1="214" x2="80" y2="225" pt="15" fk="15" />
	<TacticRule name="45 PERDIENDO X 1 ALT 2 (OTRA BANDA)" check_time="true" time="45" check_goal_condition="true" goal_condition="down_by_at_least" goals="1" check_player_event="false" player_event_player_type="anyone" player_event="receives_yellow" out_player="no_change" in_player_id="NULL" tactics="shortpass" playstyle="offensive" aggression="normal" formation="1" />
	<TacticRule name="55 MCO X MCO" check_time="true" time="60" check_goal_condition="false" goal_condition="tie" goals="1" check_player_event="false" player_event_player_type="anyone" player_event="receives_yellow" out_player="223738311" in_player_id="224556519" tactics="no_change" playstyle="no_change" aggression="no_change" formation="no_change" />
	<TacticRule name="65 MCD X MCD" check_time="true" time="60" check_goal_condition="false" goal_condition="tie" goals="1" check_player_event="false" player_event_player_type="anyone" player_event="receives_yellow" out_player="221844537" in_player_id="228445338" tactics="no_change" playstyle="no_change" aggression="no_change" formation="no_change" />
	<TacticRule name="70 DEL X DEL" check_time="true" time="70" check_goal_condition="false" goal_condition="tie" goals="1" check_player_event="false" player_event_player_type="anyone" player_event="receives_yellow" out_player="232943988" in_player_id="224556519" tactics="no_change" playstyle="no_change" aggression="no_change" formation="no_change" />
	<TacticRule name="DEF LESIONADO X 16" check_time="false" time="5" check_goal_condition="false" goal_condition="tie" goals="1" check_player_event="true" player_event_player_type="defender" player_event="injured" out_player="player_event_player" in_player_id="224519471" tactics="no_change" playstyle="no_change" aggression="no_change" formation="no_change" />
	<TacticRule name="DEF EXPULSADO" check_time="false" time="5" check_goal_condition="false" goal_condition="tie" goals="1" check_player_event="true" player_event_player_type="defender" player_event="sent_off" out_player="232943988" in_player_id="224519471" tactics="no_change" playstyle="no_change" aggression="no_change" formation="no_change" />
	<TacticRule name="Regla táctica" check_time="true" time="70" check_goal_condition="true" goal_condition="down_by_at_least" goals="1" check_player_event="false" player_event_player_type="anyone" player_event="receives_yellow" out_player="no_change" in_player_id="NULL" tactics="wings" playstyle="offensive" aggression="aggressive" formation="2" />
</SoccerTactics>`},
 {name:'ANTI SUECA',xml:`<?xml version="1.0" ?>
<SoccerTactics>
	<Team tactics="wings" playstyle="offensive" aggression="normal" captain="223618468" />
	<Pos pos="goalie" pid="225272786" x="103" y="315" x1="103" y1="315" x2="103" y2="315" pt="1" fk="1" />
	<Pos pos="normal" pid="222803686" x="174" y="218" x1="174" y1="225" x2="57" y2="240" pt="2" fk="2" />
	<Pos pos="normal" pid="224474110" x="80" y="233" x1="80" y1="225" x2="156" y2="164" pt="3" fk="3" />
	<Pos pos="normal" pid="224247383" x="127" y="233" x1="127" y1="225" x2="104" y2="164" pt="4" fk="4" />
	<Pos pos="normal" pid="225851622" x="80" y="185" x1="151" y1="185" x2="52" y2="164" pt="5" fk="5" />
	<Pos pos="normal" pid="221844537" x="127" y="185" x1="103" y1="185" x2="104" y2="240" pt="6" fk="6" />
	<Sub pos="sub" pid="232943988" x="228" y="186" x1="228" y1="186" x2="228" y2="186" pt="7" fk="7" />
	<Sub pos="sub" pid="224518201" x="228" y="140" x1="228" y1="140" x2="228" y2="140" pt="8" fk="8" />
	<Sub pos="sub" pid="224556519" x="228" y="209" x1="228" y1="209" x2="228" y2="209" pt="9" fk="9" />
	<Pos pos="normal" pid="223738311" x="104" y="145" x1="104" y1="137" x2="9" y2="240" pt="10" fk="10" />
	<Pos pos="normal" pid="227133772" x="133" y="105" x1="196" y1="63" x2="74" y2="86" pt="11" fk="11" />
	<Sub pos="sub" pid="224519471" x="228" y="163" x1="228" y1="163" x2="228" y2="163" pt="12" fk="12" />
	<Pos pos="normal" pid="223618468" x="107" y="63" x1="84" y1="80" x2="134" y2="86" pt="13" fk="13" />
	<Pos pos="normal" pid="228445338" x="78" y="105" x1="131" y1="63" x2="151" y2="240" pt="14" fk="14" />
	<Pos pos="normal" pid="224672908" x="33" y="218" x1="33" y1="225" x2="199" y2="240" pt="15" fk="15" />
	<TacticRule name="70 DEL X DEL" check_time="true" time="70" check_goal_condition="false" goal_condition="tie" goals="1" check_player_event="false" player_event_player_type="anyone" player_event="receives_yellow" out_player="228445338" in_player_id="232943988" tactics="no_change" playstyle="no_change" aggression="no_change" formation="no_change" />
	<TacticRule name="60 MCD X MCD" check_time="true" time="60" check_goal_condition="false" goal_condition="tie" goals="1" check_player_event="false" player_event_player_type="anyone" player_event="receives_yellow" out_player="221844537" in_player_id="224556519" tactics="no_change" playstyle="no_change" aggression="no_change" formation="no_change" />
	<TacticRule name="50 DEF X DEF" check_time="true" time="50" check_goal_condition="false" goal_condition="tie" goals="1" check_player_event="false" player_event_player_type="anyone" player_event="receives_yellow" out_player="224247383" in_player_id="224519471" tactics="no_change" playstyle="no_change" aggression="no_change" formation="no_change" />
	<TacticRule name="DEF LESIONADO" check_time="false" time="5" check_goal_condition="false" goal_condition="tie" goals="1" check_player_event="true" player_event_player_type="defender" player_event="injured" out_player="player_event_player" in_player_id="224518201" tactics="no_change" playstyle="no_change" aggression="no_change" formation="no_change" />
	<TacticRule name="DEF EXPULSADO" check_time="false" time="5" check_goal_condition="false" goal_condition="tie" goals="1" check_player_event="true" player_event_player_type="defender" player_event="sent_off" out_player="227133772" in_player_id="224518201" tactics="no_change" playstyle="no_change" aggression="no_change" formation="no_change" />
	<TacticRule name="Regla táctica" check_time="true" time="10" check_goal_condition="false" goal_condition="tie" goals="1" check_player_event="false" player_event_player_type="anyone" player_event="receives_yellow" out_player="no_change" in_player_id="NULL" tactics="no_change" playstyle="normal" aggression="normal" formation="no_change" />
	<TacticRule name="Regla táctica" check_time="true" time="35" check_goal_condition="true" goal_condition="down_by_at_least" goals="1" check_player_event="false" player_event_player_type="anyone" player_event="receives_yellow" out_player="no_change" in_player_id="NULL" tactics="wings" playstyle="normal" aggression="normal" formation="1" />
	<TacticRule name="Regla táctica" check_time="true" time="55" check_goal_condition="true" goal_condition="down_by_at_least" goals="1" check_player_event="false" player_event_player_type="anyone" player_event="receives_yellow" out_player="no_change" in_player_id="NULL" tactics="wings" playstyle="offensive" aggression="normal" formation="1" />
	<TacticRule name="Regla táctica" check_time="true" time="70" check_goal_condition="true" goal_condition="down_by_at_least" goals="1" check_player_event="false" player_event_player_type="anyone" player_event="receives_yellow" out_player="no_change" in_player_id="NULL" tactics="wings" playstyle="offensive" aggression="aggressive" formation="1" />
</SoccerTactics>`},
 {name:'MATANZA',xml:`<?xml version="1.0" ?>
<SoccerTactics>
	<Team tactics="shortpass" playstyle="normal" aggression="normal" captain="223618468" />
	<Pos pos="normal" pid="223618468" x="88" y="102" x1="124" y1="80" x2="133" y2="63" pt="1" fk="6" />
	<Pos pos="normal" pid="232943988" x="113" y="63" x1="77" y1="63" x2="87" y2="81" pt="2" fk="5" />
	<Pos pos="normal" pid="224247383" x="56" y="226" x1="174" y1="224" x2="37" y2="226" pt="3" fk="3" />
	<Pos pos="goalie" pid="225272786" x="103" y="315" x1="103" y1="315" x2="103" y2="315" pt="4" fk="4" />
	<Pos pos="normal" pid="224518201" x="80" y="186" x1="105" y1="185" x2="104" y2="183" pt="5" fk="1" />
	<Sub pos="sub" pid="224519471" x="228" y="186" x1="228" y1="186" x2="228" y2="186" pt="6" fk="7" />
	<Pos pos="normal" pid="225851622" x="9" y="214" x1="57" y1="185" x2="151" y2="183" pt="7" fk="8" />
	<Pos pos="normal" pid="228445338" x="103" y="146" x1="104" y1="137" x2="57" y2="183" pt="8" fk="9" />
	<Pos pos="normal" pid="222803686" x="197" y="214" x1="33" y1="226" x2="178" y2="226" pt="9" fk="10" />
	<Pos pos="normal" pid="221844537" x="127" y="186" x1="12" y1="64" x2="131" y2="226" pt="10" fk="2" />
	<Pos pos="normal" pid="224474110" x="150" y="226" x1="128" y1="225" x2="84" y2="226" pt="11" fk="11" />
	<Sub pos="sub" pid="227133772" x="228" y="209" x1="228" y1="209" x2="228" y2="209" pt="12" fk="12" />
	<Sub pos="sub" pid="223738311" x="228" y="163" x1="228" y1="163" x2="228" y2="163" pt="13" fk="13" />
	<Sub pos="sub" pid="234659128" x="228" y="140" x1="228" y1="140" x2="228" y2="140" pt="14" fk="14" />
	<Pos pos="normal" pid="224672908" x="103" y="226" x1="80" y1="226" x2="197" y2="70" pt="15" fk="15" />
	<TacticRule name="25 PERDIENDO X 2 PASAMOS A SUECA" check_time="true" time="25" check_goal_condition="true" goal_condition="down_by_at_least" goals="2" check_player_event="false" player_event_player_type="anyone" player_event="receives_yellow" out_player="221844537" in_player_id="227133772" tactics="wings" playstyle="normal" aggression="normal" formation="1" />
	<TacticRule name="45 PERDIENDO PASAMOS A SUECA" check_time="true" time="45" check_goal_condition="true" goal_condition="down_by_at_least" goals="1" check_player_event="false" player_event_player_type="anyone" player_event="receives_yellow" out_player="221844537" in_player_id="227133772" tactics="wings" playstyle="normal" aggression="normal" formation="1" />
	<TacticRule name="PERDIENDO X 3 PASAMOS A SUECA" check_time="false" time="5" check_goal_condition="true" goal_condition="down_by_at_least" goals="3" check_player_event="false" player_event_player_type="anyone" player_event="receives_yellow" out_player="221844537" in_player_id="227133772" tactics="wings" playstyle="offensive" aggression="normal" formation="1" />
	<TacticRule name="DEF EXPULSADO" check_time="false" time="5" check_goal_condition="false" goal_condition="tie" goals="1" check_player_event="true" player_event_player_type="defender" player_event="sent_off" out_player="232943988" in_player_id="234659128" tactics="no_change" playstyle="no_change" aggression="no_change" formation="no_change" />
	<TacticRule name="DEF LESIONADO" check_time="false" time="5" check_goal_condition="false" goal_condition="tie" goals="1" check_player_event="true" player_event_player_type="defender" player_event="injured" out_player="player_event_player" in_player_id="234659128" tactics="no_change" playstyle="no_change" aggression="no_change" formation="no_change" />
	<TacticRule name="45 9 X 10 MCO X MCO" check_time="true" time="45" check_goal_condition="false" goal_condition="tie" goals="1" check_player_event="false" player_event_player_type="anyone" player_event="receives_yellow" out_player="228445338" in_player_id="223738311" tactics="no_change" playstyle="no_change" aggression="no_change" formation="no_change" />
</SoccerTactics>`},
 {name:'LADEADA',xml:`<?xml version="1.0" ?>
<SoccerTactics>
	<Team tactics="wings" playstyle="offensive" aggression="normal" captain="223618468" />
	<Pos pos="normal" pid="223618468" x="96" y="81" x1="112" y1="81" x2="84" y2="80" pt="1" fk="11" />
	<Pos pos="normal" pid="221844537" x="177" y="182" x1="31" y1="182" x2="103" y2="185" pt="2" fk="3" />
	<Pos pos="normal" pid="223738311" x="175" y="121" x1="33" y1="121" x2="131" y2="63" pt="3" fk="2" />
	<Pos pos="goalie" pid="225272786" x="103" y="315" x1="103" y1="315" x2="103" y2="315" pt="4" fk="4" />
	<Pos pos="normal" pid="224247383" x="59" y="222" x1="149" y1="222" x2="33" y2="225" pt="5" fk="5" />
	<Sub pos="sub" pid="224519471" x="228" y="140" x1="228" y1="140" x2="228" y2="140" pt="6" fk="6" />
	<Pos pos="normal" pid="224518201" x="130" y="182" x1="78" y1="182" x2="104" y2="137" pt="7" fk="1" />
	<Pos pos="normal" pid="225851622" x="83" y="182" x1="125" y1="182" x2="151" y2="185" pt="8" fk="7" />
	<Pos pos="normal" pid="224474110" x="106" y="222" x1="102" y1="222" x2="127" y2="225" pt="9" fk="8" />
	<Pos pos="normal" pid="222803686" x="200" y="222" x1="8" y1="222" x2="174" y2="225" pt="10" fk="9" />
	<Sub pos="sub" pid="234659128" x="228" y="209" x1="228" y1="209" x2="228" y2="209" pt="11" fk="10" />
	<Sub pos="sub" pid="232943988" x="228" y="186" x1="228" y1="186" x2="228" y2="186" pt="12" fk="12" />
	<Pos pos="normal" pid="227133772" x="197" y="72" x1="11" y1="72" x2="196" y2="63" pt="13" fk="13" />
	<Sub pos="sub" pid="228445338" x="228" y="163" x1="228" y1="163" x2="228" y2="163" pt="14" fk="14" />
	<Pos pos="normal" pid="224672908" x="153" y="222" x1="55" y1="222" x2="80" y2="225" pt="15" fk="15" />
	<TacticRule name="Regla táctica" check_time="true" time="50" check_goal_condition="false" goal_condition="tie" goals="1" check_player_event="false" player_event_player_type="anyone" player_event="receives_yellow" out_player="224247383" in_player_id="234659128" tactics="no_change" playstyle="no_change" aggression="no_change" formation="no_change" />
	<TacticRule name="Regla táctica" check_time="true" time="50" check_goal_condition="false" goal_condition="tie" goals="1" check_player_event="false" player_event_player_type="anyone" player_event="receives_yellow" out_player="221844537" in_player_id="228445338" tactics="no_change" playstyle="no_change" aggression="no_change" formation="no_change" />
	<TacticRule name="Regla táctica" check_time="true" time="65" check_goal_condition="false" goal_condition="tie" goals="1" check_player_event="false" player_event_player_type="anyone" player_event="receives_yellow" out_player="223618468" in_player_id="232943988" tactics="no_change" playstyle="no_change" aggression="no_change" formation="no_change" />
	<TacticRule name="Regla táctica" check_time="true" time="60" check_goal_condition="true" goal_condition="ahead_by_at_least" goals="1" check_player_event="false" player_event_player_type="anyone" player_event="receives_yellow" out_player="no_change" in_player_id="NULL" tactics="wings" playstyle="offensive" aggression="normal" formation="2" />
	<TacticRule name="Regla táctica" check_time="true" time="75" check_goal_condition="true" goal_condition="down_by_at_least" goals="1" check_player_event="false" player_event_player_type="anyone" player_event="receives_yellow" out_player="no_change" in_player_id="NULL" tactics="no_change" playstyle="offensive" aggression="aggressive" formation="2" />
</SoccerTactics>`}
];

export {SEED,SEED_MATCH,SEED_RATINGS,SEED_RAW,seedPlayers,seedAnalysis,CT_ATT,CT_DEF,TACTICAS_INICIALES};
