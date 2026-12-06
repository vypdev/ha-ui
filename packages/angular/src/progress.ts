import {Component,ElementRef,Input,Renderer2,inject,type OnChanges} from '@angular/core';
import type {ProgressState} from '@vypdev/ha-ui/progress-contracts';
import type {HaProgress} from '@vypdev/ha-ui/progress';
@Component({selector:'vyp-ha-progress',standalone:true,template:''})
export class Progress implements OnChanges{
 @Input({required:true}) state!:ProgressState;
 readonly #host=inject<ElementRef<HaProgress>>(ElementRef).nativeElement;readonly #renderer=inject(Renderer2);
 ngOnChanges():void{this.#renderer.setProperty(this.#host,'state',this.state);}
}
