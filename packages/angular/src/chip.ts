import {Component,ElementRef,EventEmitter,Input,Output,Renderer2,inject,type OnChanges,type OnDestroy} from '@angular/core';
import {chipIntent,type ChipState,type ChipIntent} from '@vypdev/ha-ui/chip-badge-contracts';
import type {HaChip,ChipRequestEvent} from '@vypdev/ha-ui/chip';
@Component({selector:'vyp-ha-chip',standalone:true,template:''})
export class Chip implements OnChanges,OnDestroy {
 @Input({required:true}) state!:ChipState;@Output() readonly request=new EventEmitter<ChipRequestEvent>(false);@Output() readonly intent=new EventEmitter<ChipIntent>(false);
 readonly #host=inject<ElementRef<HaChip>>(ElementRef).nativeElement;readonly #renderer=inject(Renderer2);
 readonly #stop=this.#renderer.listen(this.#host,'ha-chip-request',(event:ChipRequestEvent)=>{if(event.composedPath()[0]!==this.#host)return;const detail=chipIntent(event.detail);this.request.emit(event);if(!event.defaultPrevented)this.intent.emit(detail);});
 ngOnChanges():void{this.#renderer.setProperty(this.#host,'state',this.state);}ngOnDestroy():void{this.#stop();}
}

@Component({selector:'vyp-ha-chip-set',standalone:true,template:'<ng-content />'})
export class ChipSet {}
