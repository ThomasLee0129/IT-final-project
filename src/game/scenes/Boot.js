import { Scene } from 'phaser';

export class Boot extends Scene
{
    constructor ()
    {
        super('Boot');
    }

    init(){

    }

    create ()
    {
        this.scene.start('Preloader');
    }
    
}
