class CharacterBase{
    _name;
    _defaultHealth;
    _health;
    _attackDamage;
    _aggroValue;


    get health(){
        return this._health;
    }
    set health(character_health){
        this._health = character_health;
    }
    
}