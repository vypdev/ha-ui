import {Component,ElementRef,EventEmitter,Input,Output,Renderer2,inject,type OnChanges,type OnDestroy} from '@angular/core';
import {expansionRequestDetail,type ExpansionState,type ExpansionRequestDetail} from '@vypdev/ha-ui/expansion-contracts';
import type {HaExpansion,ExpansionRequestEvent} from '@vypdev/ha-ui/expansion';
@Component({selector:'vyp-ha-expansion',standalone:true,template:'<ng-content />'})
export class Expansion implements OnChanges,OnDestroy {
 @Input({required:true}) state!:ExpansionState;@Output() readonly expandedRequest=new EventEmitter<ExpansionRequestEvent>(false);@Output() readonly expandedChange=new EventEmitter<ExpansionRequestDetail>(false);
 readonly #host=inject<ElementRef<HaExpansion>>(ElementRef).nativeElement;readonly #renderer=inject(Renderer2);
 readonly #stop=this.#renderer.listen(this.#host,'ha-expansion-request',(event:ExpansionRequestEvent)=>{if(event.composedPath()[0]!==this.#host)return;const detail=expansionRequestDetail(event.detail);this.expandedRequest.emit(event);if(!event.defaultPrevented)this.expandedChange.emit(detail);});
 ngOnChanges():void{this.#renderer.setProperty(this.#host,'state',this.state);}ngOnDestroy():void{this.#stop();}
}
