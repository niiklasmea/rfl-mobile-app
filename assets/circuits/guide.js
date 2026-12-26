// RFL simulator notes. Full-length F1 laps are reference values, not league rules.
const drivingNotes = [
  [
    ["Wüstenkurs","Desert circuit"], ["Kurve 10","Turn 10"],
    ["Vier lange Geraden wechseln sich mit engen Ausgängen ab. Auf dem rauen Asphalt von Sakhir arbeiten vor allem die Hinterreifen.","Four long straights meet tight exits. Sakhir’s abrasive surface is especially demanding on the rear tyres."],
    ["Bremse für die enge Linkskurve schon in der Rechtskurve davor. Löse die Bremse beim Einlenken, damit das linke Vorderrad frei rollt.","Start braking for the tight left while still turning right. Ease off as you turn in to keep the left front rolling."],
    ["Nutze den Windschatten auf der Zielgeraden. Innen in Kurve 1 musst du für die folgende Linkskurve Platz lassen.","Use the tow on the main straight. Leave room for the following left if you take the inside at Turn 1."],
    ["Mittlerer Abtrieb. Gib aus Kurve 8 erst bei sich öffnender Lenkung volles Gas.","Medium downforce. Unwind the wheel before going full throttle out of Turn 8."]
  ],[
    ["Permanente Strecke","Permanent circuit"],["Die Schnecke","The snail"],
    ["Der Kurs folgt dem chinesischen Schriftzeichen 上. Auf die lange erste Rechtskurve folgt im letzten Sektor eine der längsten Geraden im Kalender.","The layout echoes the character 上. A tightening opening right contrasts with one of the calendar’s longest straights in the final sector."],
    ["Die Kurven 1 und 2 ziehen sich zu. Lass den Wagen erst weit außen laufen und suche den späten Scheitelpunkt.","Turns 1 and 2 tighten up. Stay wide on entry and wait for the late apex."],
    ["Bereite auf der langen Rechtskurve 13 eine saubere Ausfahrt vor. Am Ende der Gegengeraden wartet die Haarnadel 14.","Prioritise the exit of the long right at Turn 13. Attack into the Turn 14 hairpin at the end of the back straight."],
    ["Mittlerer Abtrieb. Schone den linken Vorderreifen in den langen Rechtskurven.","Medium downforce. Protect the front left through the long right-handers."]
  ],[
    ["Achterkurs","Figure of eight"],["S-Kurven","The Esses"],
    ["In Suzuka kreuzt die Strecke auf einer Brücke ihren eigenen Verlauf. Die schnellen Richtungswechsel im ersten Sektor prägen die Runde.","Suzuka crosses over itself on a bridge. Fast changes of direction in the opening sector set the rhythm."],
    ["Nimm in den S-Kurven lieber etwas weniger Tempo in den ersten Bogen mit. So triffst du die nächsten Scheitelpunkte ohne Korrektur.","Trade a little entry speed in the Esses for a clean line through the following apexes."],
    ["Halte durch Spoon den Kontakt und nutze den Windschatten Richtung 130R. Die letzte Schikane ist die beste Gelegenheit zum Anbremsen.","Stay close through Spoon and pick up the tow towards 130R. Make your move under braking into the final chicane."],
    ["Viel Abtrieb und eine präzise Vorderachse. Vermeide abruptes Lupfen in schnellen Kurven.","High downforce and a responsive front end. Avoid sudden lifts through the fast corners."]
  ],[
    ["Stadionkurs","Stadium circuit"],["Schikane 14–15","Chicane 14–15"],
    ["Rund um das Hard Rock Stadium wechseln sich schnelle Bögen, lange Geraden und eine sehr enge Passage unter den Brücken ab.","The lap around Hard Rock Stadium combines flowing bends, long straights and a tight section beneath the bridges."],
    ["Bremse vor der Kuppe und halte das Auto über die hohen Randsteine ruhig. Die Ausfahrt aus Kurve 16 zählt für die ganze Gerade.","Brake before the crest and keep the car settled over the kerbs. Your exit from Turn 16 matters all the way down the straight."],
    ["Zieh vor Kurve 17 aus dem Windschatten. Der enge Linksknick belohnt einen späten Scheitelpunkt.","Pull out of the tow before Turn 17. The tight left rewards a late apex."],
    ["Mittlerer Abtrieb. Eine weichere Federung kann die Schikane entschärfen.","Medium downforce. Softer suspension can help over the chicane."]
  ],[
    ["Dünenkurs","Dune circuit"],["Hugenholtzbocht","Hugenholtzbocht"],
    ["Die Strecke schlängelt sich an der Nordsee durch die Dünen. Überhöhte Kurven eröffnen mehrere Linien auf dem schmalen Asphalt.","The circuit winds through North Sea dunes. Steep banking opens up alternative lines on a narrow ribbon of asphalt."],
    ["Probiere in Kurve 3 die hohe Linie. Nutze das Gefälle am Ausgang für Schwung zum schnellen Mittelteil.","Try the high line in Turn 3. Use the downhill exit to build speed towards the fast middle sector."],
    ["Bleib in der überhöhten Zielkurve nah dran. Tarzan am Ende der Geraden bietet innen und außen Platz.","Stay close through the banked final turn. Tarzan offers a chance both inside and outside at the end of the straight."],
    ["Viel Abtrieb. Halte in den schnellen Kuppen eine ruhige Lenkradstellung.","High downforce. Keep the steering smooth over the fast crests."]
  ],[
    ["Inselkurs","Island circuit"],["Wall of Champions","Wall of Champions"],
    ["Auf der Île Notre-Dame liegen schnelle Schikanen zwischen langen Vollgasabschnitten. Die Mauern stehen direkt an den Ausgängen.","On Île Notre-Dame, quick chicanes break up long full-throttle sections. The walls sit right on the exits."],
    ["Fahre die letzte Schikane so an, dass du den zweiten Randstein gerade überquerst. Lass am Ausgang etwas Luft zur Mauer.","Line up the final chicane to cross the second kerb straight. Leave a margin to the wall on exit."],
    ["Setze in der Haarnadel auf Traktion. Auf der folgenden Geraden kannst du bis zur letzten Schikane angreifen.","Prioritise traction out of the hairpin. Use the following straight to challenge into the final chicane."],
    ["Eher wenig Abtrieb. Ein stabiles Heck beim Bremsen hilft in den Schikanen.","Lower downforce. A stable rear under braking helps through the chicanes."]
  ],[
    ["Ardennenkurs","Ardennes circuit"],["Eau Rouge & Raidillon","Eau Rouge & Raidillon"],
    ["Spa ist mit über sieben Kilometern die längste Strecke der Saison. An verschiedenen Stellen kann der Grip durch Regen stark variieren.","At over seven kilometres, Spa is the season’s longest circuit. Rain can change grip dramatically from corner to corner."],
    ["Finde die Linie für den Anstieg schon vor der Senke. Über der blinden Kuppe ist ein ruhiges Auto entscheidend.","Set up for the climb before the compression. Keep the car settled across the blind crest."],
    ["Fahre La Source mit spätem Scheitelpunkt. Bleib bis zur Kemmel-Geraden dran und greife vor Les Combes an.","Use a late apex at La Source. Stay in touch onto the Kemmel Straight and challenge into Les Combes."],
    ["Mittlerer Abtrieb. Vergleiche den Zeitgewinn auf den Geraden mit dem Verlust in Pouhon.","Medium downforce. Weigh straight-line gains against the time lost through Pouhon."]
  ],[
    ["Stadtkurs","Street circuit"],["Kurve 13","Turn 13"],
    ["Entlang des Roten Meeres ist Jeddah mit 27 Kurven der kurvenreichste Kurs dieser Saison. Viele Scheitelpunkte liegen hinter Mauern.","With 27 corners, Jeddah has the most turns this season. Many apexes along this Red Sea circuit are hidden behind walls."],
    ["Nutze die Überhöhung der langen Linkskurve. Öffne beim Herausbeschleunigen die Lenkung gleichmäßig.","Use the banking through the long left. Progressively unwind the steering on exit."],
    ["Setze vor der letzten Kurve zum Angriff an oder nimm mehr Schwung auf die Zielgerade für Kurve 1 mit.","Attack into the final turn or carry extra speed onto the pit straight for a move at Turn 1."],
    ["Mittlerer bis geringer Abtrieb. Eine ruhige Hinterachse hilft bei schnellen Richtungswechseln.","Medium to low downforce. A stable rear helps through rapid changes of direction."]
  ],[
    ["Flutlichtkurs","Floodlit circuit"],["Kurven 12–14","Turns 12–14"],
    ["Lusail wurde für Motorradrennen gebaut. Viele mittelschnelle und schnelle Kurven folgen ohne lange Pause aufeinander.","Lusail was built for motorcycles. Medium and high-speed bends follow one another with little respite."],
    ["Behandle die drei Rechtskurven wie einen langen Bogen. Vermeide eine zu enge Linie am ersten Scheitelpunkt.","Treat the three right-handers as a single sweeping arc. Avoid pinching the first apex."],
    ["Bleib am Ausgang der letzten Rechtskurve im Windschatten. Vor Kurve 1 liegt die längste Bremszone der Runde.","Pick up a tow off the last right-hander. Turn 1 offers the longest braking zone of the lap."],
    ["Viel Abtrieb. Halte die Vorderreifen durch sanftes Einlenken im Temperaturfenster.","High downforce. Use smooth steering inputs to manage front tyre temperature."]
  ],[
    ["Hafenkurs","Marina circuit"],["Kurve 9","Turn 9"],
    ["Auf Yas Island führen zwei lange Geraden zum engen Abschnitt am Yachthafen. Seit dem Umbau 2021 ist der Kurs deutlich flüssiger.","On Yas Island, two long straights lead into the tight marina section. A 2021 redesign made the lap more flowing."],
    ["Nutze die Breite am Eingang der überhöhten Kurve 9. Warte mit dem Gas, bis du die Ausfahrt unter Kontrolle hast.","Use the width on entry to banked Turn 9. Wait until the exit is in sight before feeding in the power."],
    ["Bereite den Angriff in der Haarnadel 5 vor. Nach der ersten langen Geraden folgt die Schikane 6 und 7.","Set up your move at the Turn 5 hairpin. The first long straight leads to the Turn 6–7 chicane."],
    ["Mittlerer Abtrieb. Bewahre die Hinterreifen für die langsamen Kurven am Hotel.","Medium downforce. Save rear grip for the slower turns around the hotel."]
  ]
];
