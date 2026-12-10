class CharacterBase{
    _name;
    _defaultHealth;
    _health;
    _attackDamage;
    _aggroValue;


    takeDamage(damageAmount){
        if (damageAmount <= 0) {
            return this;
        }
        this._health -= damageAmount;
        if (this._health < 0) {
            this._health = 0;
        }
        console.log(`${this._name} took ${damageAmount} damage and now has ${this._health} health.`);
        return this;
    }
}