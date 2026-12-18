<?xml version="1.0" encoding="UTF-8"?>
<tileset version="1.10" tiledversion="1.11.2" name="enemies-vampire_take_damage" tilewidth="32" tileheight="32" tilecount="5" columns="5">
 <editorsettings>
  <export target="enemies-vampire_take_damage.json" format="json"/>
 </editorsettings>
 <image source="enemies-vampire_take_damage.png" width="160" height="32"/>
 <tile id="0">
  <objectgroup draworder="index" id="2">
   <object id="1" x="7" y="13" width="12" height="16"/>
  </objectgroup>
 </tile>
 <tile id="1">
  <objectgroup draworder="index" id="2">
   <object id="1" x="6" y="12" width="14" height="17"/>
  </objectgroup>
 </tile>
 <tile id="2">
  <objectgroup draworder="index" id="2">
   <object id="1" x="3" y="12" width="16" height="17"/>
  </objectgroup>
 </tile>
 <tile id="3">
  <objectgroup draworder="index" id="2">
   <object id="1" x="6" y="11" width="14" height="18"/>
  </objectgroup>
 </tile>
 <tile id="4">
  <objectgroup draworder="index" id="2">
   <object id="1" x="7" y="13" width="12" height="16"/>
  </objectgroup>
  <animation>
   <frame tileid="0" duration="120"/>
   <frame tileid="1" duration="120"/>
   <frame tileid="2" duration="120"/>
   <frame tileid="3" duration="120"/>
   <frame tileid="4" duration="120"/>
  </animation>
 </tile>
</tileset>
