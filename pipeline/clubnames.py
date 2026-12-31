"""One readable name for every club, whichever source it came from."""
import functools, re, wiki, tables as T
FIX = {}
def add(name, *raw):
    for x in (name,) + raw: FIX[T.key(x)] = name
for r in wiki.registry():
    if r['league'] == 'football-clubs': add(r['name'], r['wiki'], re.sub(r' \(.*', '', r['wiki']))
for line in """Atlético Madrid|Atletico Madrid|Atlético de Madrid|Club Atlético de Madrid|Atletico de Madrid
Barcelona|FC Barcelona
Roma|Associazione Sportiva Roma|AS Roma
Lazio|Società Sportiva Lazio|Società Sportiva Lazio S.p.A.|Lazio Roma|SS Lazio|S.S. Lazio
Napoli|SSC Napoli|S.S.C. Napoli|Società Sportiva Calcio Napoli
Inter Milan|Inter|Internazionale|Football Club Internazionale Milano|Inter Mailand|FC Internazionale Milano
AC Milan|Milan|Associazione Calcio Milan|A.C. Milan
Torino|Torino FC|Torino Calcio|AC Torino
Fiorentina|ACF Fiorentina|AC Fiorentina
Juventus|Juventus FC|Juventus Turin|Juventus F.C.
Ajax|Ajax Amsterdam|AFC Ajax
PSV|PSV Eindhoven|Eindhoven PSV|Eindhovense Voetbalvereniging Philips Sport Vereniging
Feyenoord|Feijenoord|Feyenoord Rotterdam|SC Feyenoord Rotterdam
Olympiacos|Olympiakos Syndesmos Filathlon Peiraios|Olympiakos|Olympiacos Piraeus|Olympiakos Piraeus
Real Betis|Real Betis Balompié|Betis
Fenerbahçe|Fenerbahce|Fenerbahçe SK
Galatasaray|Galatasaray SK
Beşiktaş|Beşiktaş Jimnastik Kulübü|Besiktas|Besiktas JK
Lyon|Olympique Lyon|Olympique Lyonnais
Marseille|Olympique Marseille|Olympique de Marseille
Lille|LOSC Lille|Lille OSC
Saint-Étienne|AS Saint-Etienne|Saint-Etienne|AS Saint-Étienne
Monaco|AS Monaco|AS Monaco FC
Paris Saint-Germain|Paris Saint-Germain FC|Paris SG
Bayern Munich|Bayern Munchen|FC Bayern München|Bayern München
Borussia Mönchengladbach|Bor. Monchengladbach|Borussia Monchengladbach
Hamburger SV|Hamburg
Schalke 04|FC Schalke 04
Werder Bremen|SV Werder Bremen
Eintracht Frankfurt|Frankfurt
Bayer Leverkusen|Bayer 04 Leverkusen|Leverkusen
Borussia Dortmund|Dortmund
Porto|FC Porto|Futebol Clube do Porto
Benfica|SL Benfica|Sport Lisboa e Benfica
Sporting CP|Sp Lisbon|Sporting Lisbon|Sporting Clube de Portugal
Red Star Belgrade|Crvena Zvezda|FK Crvena Zvezda
Wolves|Wolverhampton Wanderers
Tottenham Hotspur|Tottenham
Brighton|Brighton & Hove Albion|Brighton and Hove Albion
Sevilla|Sevilla FC
Valencia|Valencia CF
Villarreal|Villarreal CF
Boca Juniors|Club Atlético Boca Juniors|CA Boca Juniors
River Plate|CA River Plate|Club Atlético River Plate
Corinthians|Sport Club Corinthians Paulista|SC Corinthians Paulista
Flamengo|CR Flamengo|Clube de Regatas do Flamengo
Palmeiras|Sociedade Esportiva Palmeiras|SE Palmeiras
Santos|Santos FC|Santos Futebol Clube
São Paulo|São Paulo FC|Sao Paulo|São Paulo Futebol Clube|Sao Paulo Futebol Clube
Inter Miami|Inter Miami CF|Club Internacional de Fútbol Miami
LA Galaxy|Los Angeles Galaxy
Al Hilal|Al-Hilal SFC|Al-Hilal Riad|Al Hilal SFC|Al-Hilal|Al-Hilal Saudi FC
Al Nassr|Al-Nassr FC|Al-Nassr|Al-Nassr Riad
Al Ahly|Al Ahly FC|Al-Ahly|Al Ahly Cairo
Club América|CF América|Club America|CF America
Hamburg|_
Celta Vigo|Celta de Vigo|RC Celta de Vigo|Celta
Espanyol|RCD Espanyol Barcelona|Espanyol Barcelona|RCD Espanyol
Deportivo La Coruña|Deportivo de La Coruña|Deportivo La Coruna
Zaragoza|Real Zaragoza
Valladolid|Real Valladolid|Real Valladolid CF
Osasuna|CA Osasuna
Racing Santander|Real Racing Club
Las Palmas|UD Las Palmas
Mallorca|RCD Mallorca|Real Mallorca
Granada|Granada CF
Elche|Elche CF
Getafe|Getafe CF
Alavés|CD Alaves|Deportivo Alavés|Alaves
Málaga|Malaga CF|Málaga CF
CD Málaga|CD Malaga
Hércules|Hercules CF|Hercules
Cádiz|Cadiz CF|Cádiz CF
Levante|Levante UD
Tenerife|CD Tenerife
Sabadell|CE Sabadell
Salamanca|UD Salamanca
Almería|UD Almería|UD Almeria
Leganés|CD Leganés|CD Leganes
Girona|Girona FC
Eibar|SD Eibar
Huesca|SD Huesca
Sporting Gijón|Sporting Gijon
Real Oviedo|Oviedo
Castellón|CD Castellon
Logroñés|CD Logrones
Córdoba|Cordoba CF|Córdoba CF
Burgos|Real Burgos
Bologna|Bologna FC|Bologna Football Club 1909
Udinese|Udinese Calcio
Genoa|Genoa CFC
Cagliari|Cagliari Calcio
Sampdoria|UC Sampdoria
Palermo|US Palermo|US Città di Palermo
Bari|AS Bari
Triestina|Unione Triestina|US Triestina
Brescia|Brescia Calcio
Vicenza|Lanerossi Vicenza|Vicenza Calcio
Lecce|US Lecce
SPAL|SPAL 1907 Ferrara|SPAL Ferrara
Chievo|Chievo Verona|AC Chievo Verona
Empoli|Empoli FC
Catania|Calcio Catania
Padova|Calcio Padova
Parma|Parma FC|Parma AC|Parma Calcio 1913
Ascoli|Ascoli Calcio
Venezia|AC Venezia|Venezia FC
Modena|Modena FC
Como|Como Calcio|Como 1907
Novara|Novara Calcio
Alessandria|US Alessandria 1912|US Alessandria
Sassuolo|US Sassuolo
Spezia|Spezia Calcio
Frosinone|Frosinone Calcio
Benevento|Benevento Calcio
Crotone|FC Crotone
Salernitana|US Salernitana 1919|US Salernitana
Monza|AC Monza
Cremonese|US Cremonese
Pisa|AC Pisa|Pisa Sporting Club|AC Pisa 1909
Perugia|AC Perugia
Siena|AC Siena
Reggina|Reggina Calcio
Foggia|US Foggia
Livorno|AS Livorno
Pescara|Delfino Pescara 1936|Pescara Calcio
Stuttgart|VfB Stuttgart
Köln|1. FC Koln|1.FC Köln|1. FC Köln|FC Köln
Hannover 96|Hannover
Hertha Berlin|Hertha BSC|Hertha BSC Berlin
Kaiserslautern|1. FC Kaiserslautern|1.FC Kaiserslautern
Nürnberg|1. FC Nurnberg|1.FC Nuremberg|1.FC Nürnberg|1. FC Nürnberg
Bochum|VfL Bochum
Karlsruhe|Karlsruher SC
Freiburg|SC Freiburg
Duisburg|MSV Duisburg|Meidericher SV
Fortuna Düsseldorf|Fortuna Dusseldorf
Eintracht Braunschweig|Braunschweig
St. Pauli|FC St. Pauli
Arminia Bielefeld|DSC Arminia Bielefeld
Mainz|1. FSV Mainz 05|1.FSV Mainz 05|Mainz 05
Greuther Fürth|SpVgg Greuther Furth|SpVgg Greuther Fürth
Wolfsburg|VfL Wolfsburg
Darmstadt|SV Darmstadt 98
Augsburg|FC Augsburg
Union Berlin|1.FC Union Berlin|1. FC Union Berlin
Hoffenheim|TSG 1899 Hoffenheim|TSG Hoffenheim|1899 Hoffenheim
Heidenheim|1. Fußballclub Heidenheim 1846|1.FC Heidenheim 1846|1. FC Heidenheim
Holstein Kiel|Kiel
Paderborn|SC Paderborn 07|SC Paderborn
Ingolstadt|FC Ingolstadt 04|FC Ingolstadt
Hansa Rostock|FC Hansa Rostock
Energie Cottbus|FC Energie Cottbus
KFC Uerdingen|Bayer Uerdingen|KFC Uerdingen 05
1860 Munich|TSV 1860 Munchen|TSV 1860 München|1860 Munchen
Bordeaux|Girondins Bordeaux|FC Girondins Bordeaux
Rennes|Stade Rennes|Stade Rennais|Stade Rennais FC
Nice|OGC Nice
Sochaux|FC Sochaux|FC Sochaux-Montbéliard
Lens|RC Lens
Strasbourg|RC Strasbourg|Strasbourg Alsace|RC Strasbourg Alsace
Metz|FC Metz
Nantes|FC Nantes
Toulouse|Toulouse FC
Nancy|AS Nancy|AS Nancy-Lorraine
Reims|Stade Reims|Stade de Reims
Nîmes|Nimes Olympique|Nîmes Olympique
Auxerre|AJ Auxerre
Bastia|SC Bastia
Angers|Angers SCO
Montpellier|Montpellier HSC
Racing Paris|Racing Club de France|RC Paris
Valenciennes|US Valenciennes-Anzin|Valenciennes FC
Le Havre|Le Havre AC
Rouen|FC Rouen
Caen|SM Caen
Lorient|FC Lorient
Cannes|AS Cannes
Ajaccio|AC Ajaccio
Laval|Stade Laval
Guingamp|EA Guingamp
Troyes|ESTAC Troyes
Dijon|Dijon FCO
Brest|Stade Brestois 29|Stade Brest
Clermont|Clermont Foot 63
Amiens|Amiens SC
Sparta Rotterdam|_
Twente|FC Twente|Twente Enschede|Twente Enschede FC|FC Twente Enschede
Utrecht|FC Utrecht
NAC Breda|NAC
Willem II|Willem II Tilburg
Groningen|FC Groningen
NEC|NEC Nijmegen
Roda JC|Roda JC Kerkrade
Vitesse|Vitesse Arnhem
Fortuna Sittard|Fortuna Sittardia Combinatie
Heerenveen|sc Heerenveen|SC Heerenveen
AZ|AZ Alkmaar|AZ '67 Alkmaar
Volendam|FC Volendam
Excelsior|SBV Excelsior|Excelsior Rotterdam
Heracles|Heracles Almelo
Cambuur|SC Cambuur|Cambuur Leeuwarden
Emmen|FC Emmen
Braga|Sp Braga|SC Braga|Sporting Braga
Vitória Guimarães|Guimaraes|Vitória Guimarães SC|Vitoria Guimaraes
Marítimo|Maritimo|CS Marítimo
Boavista|Boavista FC
Vitória Setúbal|Setubal|Vitória Setúbal FC
Paços de Ferreira|Pacos Ferreira|FC Paços de Ferreira
Nacional|CD Nacional
União de Leiria|Leiria|UD Leiria
Académica|Academica|Académica Coimbra
Estrela da Amadora|Est Amadora|Estrela Amadora|CF Estrela Amadora
Estoril|GD Estoril Praia
Beira-Mar|Beira Mar|SC Beira-Mar
Santa Clara|CD Santa Clara
Tondela|CD Tondela
Chaves|Desp. Chaves|GD Chaves
Famalicão|Famalicao|FC Famalicão
Belenenses|CF Os Belenenses|B SAD
Aves|Desportivo Aves|CD Aves
Feirense|CD Feirense
Casa Pia|Casa Pia AC
Hearts|Heart of Midlothian|Heart of Midlothian FC
St Johnstone|St. Johnstone|St. Johnstone FC
St Mirren|St. Mirren|St. Mirren FC
Partick Thistle|Partick
Raith Rovers|Raith Rvs
Hamilton Academical|Hamilton
Inverness|Inverness C|Inverness Caledonian Thistle
Queen of the South|Queen of Sth
Queen's Park|Queens Park
Ayr United|Ayr
Dunfermline|Dunfermline Athletic
Başakşehir|Buyuksehyr|Basaksehir|Istanbul Basaksehir FK|İstanbul Başakşehir
Gençlerbirliği|Genclerbirligi|Gençlerbirliği Spor Kulübü|Genclerbirligi Ankara
Ankaragücü|Ankaragucu|MKE Ankaragücü
Rizespor|Caykur Rizespor|Çaykur Rizespor
Kasımpaşa|Kasimpasa
Göztepe|Goztep|Goztepe
Karabükspor|Karabukspor|Kardemir Karabükspor
Eskişehirspor|Eskisehirspor
Akhisarspor|Akhisar Belediyespor
Adana Demirspor|Ad. Demirspor
Fatih Karagümrük|Karagumruk
PAOK|Panthessalonikios Athlitikos Omilos Konstantinoupoliton|PAOK Thessaloniki
Panathinaikos|Panathinaikos Athlitikos Omilos|Panathinaikos Athens
AEK Athens|AEK|Athlitiki Enosi Konstantinoupoleos
OFI|Omilos Filathlon Irakliou|OFI Crete
Aris|Aris Thessalonikis|Aris Thessaloniki
Atromitos|APS Atromitos Athinon|Atromitos Athens
Asteras Tripolis|A.G.S Asteras Tripolis
Panetolikos|Panetolikos Agrinio
PAS Giannina|Giannina
Levadiakos|Levadeiakos|APO Levadiakos Football Club
Panionios|Panionios Athens
Larissa|Larisa|Athlitiki Enosi Larisas
Xanthi|AO Xanthi
Lamia|PAS Lamia 1964
Platanias|AO Platanias
Volos|Volos NFC|Volou Neos Podosferikos Syllogos
Kerkyra|AOK Kerkyra
Apollon Smyrnis|Apollon
Zenit Saint Petersburg|AO FK Zenit Sankt-Peterburg|Zenit St. Petersburg|Zenit
CSKA Moscow|PFK CSKA Moskva|CSKA Moskva
Lokomotiv Moscow|Футбольный клуб "Локомотив" Москва|Lokomotiv Moskva
Spartak Moscow|FK Spartak Moskva|Spartak Moskva
Dynamo Moscow|FK Dinamo Moskva|Dinamo Moskva
Krasnodar|FK Krasnodar
Rostov|FK Rostov
Dynamo Kyiv|Dinamo Kiev|Dynamo Kiev
Club Brugge|Club Brugge KV
Anderlecht|RSC Anderlecht
Genk|KRC Genk
Gent|KAA Gent
Standard Liège|Standard Liege
Sparta Prague|Sparta Praha|AC Sparta Praha
Slavia Prague|Slavia Praha|SK Slavia Prague
Viktoria Plzeň|Viktoria Plzen
Dukla Prague|Dukla Praha
Dinamo Zagreb|GNK Dinamo Zagreb
Hajduk Split|HNK Hajduk Split
Partizan Belgrade|FK Partizan Belgrade|Partizan
Steaua București|Steaua Bucuresti|FCSB
Dinamo București|Dinamo Bucuresti
Salzburg|Fußballclub Red Bull Salzburg|Red Bull Salzburg|SV Austria Salzburg
Rapid Vienna|Rapid Wien
Austria Vienna|Austria Wien|FK Austria Vienna
Sturm Graz|SK Sturm Graz
Copenhagen|FC Copenhagen|Kobenhavn|FC København
Brøndby|Bröndby IF|Brondby IF|Brøndby IF
Midtjylland|FC Midtjylland
Malmö|Malmo FF|Malmö Fotbollförening|Malmö FF
Göteborg|IFK Goteborg|IFK Göteborg
Rosenborg|Rosenborg BK|Rosenborg Ballklub
Molde|Molde Fotballklubb|Molde FK
Bodø/Glimt|FK Bodø/Glimt|Bodø / Glimt|Fotballklubben Bodø/Glimt
HJK|HJK Helsinki
Basel|Basel 1893|FC Basel 1893|FC Basel
Grasshoppers|Grasshoppers Zurich|Grasshopper Club Zurich
Young Boys|BSC Young Boys
Zürich|FC Zurich
Legia Warsaw|Legia Warszawa
Lech Poznań|Lech Poznan
Wisła Kraków|Wisla Krakow
Widzew Łódź|Widzew Lodz
Górnik Zabrze|Gornik Zabrze
Slovan Bratislava|SK Slovan Bratislava
Ferencváros|Ferencvaros|Ferencvárosi TC|Ferencvarosi TC
Újpest|Ujpesti Dozsa SC
MTK Budapest|Budapesti Voros Lobogo
Vasas|Budapesti Vasas
CSKA Sofia|_
Levski Sofia|_
APOEL|APOEL Nikosia|APOEL Nicosia
Qarabağ|Qarabag|Qarabağ FK
Shakhtar Donetsk|_
Bournemouth|AFC Bournemouth
QPR|Queens Park Rangers
West Brom|West Bromwich Albion
Leicester City|Leicester Fosse
Birmingham City|Small Heath
Grêmio|Gremio|Grêmio Foot-Ball Porto Alegrense|Grêmio|Gremio Porto Alegre|Grêmio FBPA
Internacional|Sport Club Internacional|SC Internacional Porto Alegre
Atlético Mineiro|Atletico-MG|Atlético-MG|Clube Atlético Mineiro|CA Mineiro
Athletico Paranaense|Athletico-PR|Atlético-PR|Atletico-PR|Club Athletico Paranaense|CA Paranaense
Cruzeiro|Cruzeiro EC|Cruzeiro Esporte Clube
Fluminense|Fluminense RJ|Fluminense Football Club|Fluminense FC
Botafogo|Botafogo RJ|Botafogo de Futebol e Regatas|Botafogo FR
Vasco da Gama|CR Vasco da Gama|Vasco|Vasco RJ
Bahia|EC Bahia|EC Bahia BA|Esporte Clube Bahia
Fortaleza|Fortaleza EC|Fortaleza Esporte Clube|Fortaleza CE
Independiente|CA Independiente|Club Atlético Independiente
Racing Club|Racing Club de Avellaneda
San Lorenzo|CA San Lorenzo de Almagro|San Lorenzo de Almagro|CA San Lorenzo
New York Red Bulls|_
D.C. United|DC United
Red Bull Bragantino|RB Bragantino|Bragantino
Sport Recife|SC do Recife|Sport Club do Recife
Coritiba|Coritiba FBC|Coritiba Foot Ball Club
Vitória|EC Vitória
Ceará|Ceará SC
Juventude|EC Juventude
Cuiabá|Cuiabá EC
Goiás|Goiás EC
América Mineiro|América-MG
Estudiantes|Estudiantes de La Plata|CA Estudiantes de La Plata
Vélez Sarsfield|CA Vélez Sarsfield
Rosario Central|CA Rosario Central
Newell's Old Boys|CA Newell's Old Boys
Peñarol|CA Peñarol|Club Atlético Peñarol
Nacional (Uruguay)|Club Nacional de Football
Al Ittihad|Al-Ittihad Club|Al-Ittihad|Al-Ittihad Jeddah
Al Ahli|Al-Ahli SFC|Al-Ahli""".split('\n'): add(*[x for x in line.split('|') if x != '_'])
for r in wiki.registry():      # the name we already use for a club always wins
    if r['league'] == 'football-clubs':
        was = FIX[T.key(r['name'])]
        for k, v in FIX.items():
            if v == was: FIX[k] = r['name']
EDGE = r'^(?:1\. ?FC|A?FC|FK|CF|CD|SC|SK|SV|AS|AC|SS|US|RC|UD|RCD|GD|VfB|VfL|TSV|NK|HNK|KV|IF|IFK|AO|AE|PFC|PFK|Clube|Club) (?=\S{4})| (?:A?FC|F\.C\.|A\.F\.C\.|CF|C\.F\.|SC|S\.C\.|FK|SK|IF|BK|FF|IK|AC|SAD|KV|NFC|Boldklub|Spor Kulübü|Football Club|Futbol Club|Fotbollförening|Fotballklubb|Ballklub|Calcio)$|,? \(.*\)$'
@functools.lru_cache(None)
def disp(raw):
    raw = (raw or '').strip(); k = T.key(raw)
    if k in FIX: return FIX[k]
    s = re.sub(EDGE, '', raw).strip(); s = re.sub(EDGE, '', s).strip()
    return FIX.get(T.key(s), s or raw)
