import {Component,ElementRef,EventEmitter,Input,Output,Renderer2,inject,type OnChanges,type OnDestroy} from '@angular/core';
import {tooltipRequestDetail,type TooltipState,type TooltipRequestDetail} from '@vypdev/ha-ui/tooltip-contracts';
import type {HaTooltip,TooltipRequestEvent} from '@vypdev/ha-ui/tooltip';
@Component({selector:'vyp-ha-tooltip',standalone:true,template:'<ng-content />'})
export class Tooltip implements OnChanges,OnDestroy {
 @Input({required:true}) state!:TooltipState;@Input() anchor:HTMLElement|null=null;
 @Output() readonly openRequest=new EventEmitter<TooltipRequestEvent>(false);
 @Output() readonly openChange=new EventEmitter<TooltipRequestDetail>(false);
 readonly #host=inject<ElementRef<HaTooltip>>(ElementRef).nativeElement;readonly #renderer=inject(Renderer2);
 readonly #stop=this.#renderer.listen(this.#host,'ha-tooltip-request',(event:TooltipRequestEvent)=>{if(event.composedPath()[0]!==this.#host)return;const detail=tooltipRequestDetail(event.detail);this.openRequest.emit(event);if(!event.defaultPrevented)this.openChange.emit(detail);});
 ngOnChanges():void{this.#renderer.setProperty(this.#host,'state',this.state);this.#renderer.setProperty(this.#host,'anchor',this.anchor);}
 ngOnDestroy():void{this.#stop();}
}
