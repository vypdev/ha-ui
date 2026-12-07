import {Component,ElementRef,EventEmitter,Input,Output,Renderer2,inject,type OnChanges,type OnDestroy} from '@angular/core';
import {rowPressDetail,type InteractiveRowState,type ListState,type RowPressDetail} from '@vypdev/ha-ui/interactive-row-contracts';
import type {HaInteractiveRow,RowPressEvent} from '@vypdev/ha-ui/interactive-row';
import type {HaList} from '@vypdev/ha-ui/list';
function bindCommand(host:HTMLElement,renderer:Renderer2,eventName:string,observe:EventEmitter<RowPressEvent>,accept:EventEmitter<RowPressDetail>):()=>void{
 return renderer.listen(host,eventName,(event:RowPressEvent)=>{if(event.composedPath()[0]!==host)return;const detail=rowPressDetail(event.detail);observe.emit(event);if(!event.defaultPrevented)accept.emit(detail);});
}
@Component({selector:'vyp-ha-interactive-row',standalone:true,template:'<ng-content />'})
export class InteractiveRow implements OnChanges,OnDestroy{
 @Input({required:true}) state!:InteractiveRowState;@Output() readonly pressRequest=new EventEmitter<RowPressEvent>(false);@Output() readonly press=new EventEmitter<RowPressDetail>(false);
 readonly #host=inject<ElementRef<HaInteractiveRow>>(ElementRef).nativeElement;readonly #renderer=inject(Renderer2);readonly #stop=bindCommand(this.#host,this.#renderer,'ha-row-request',this.pressRequest,this.press);
 ngOnChanges():void{this.#renderer.setProperty(this.#host,'state',this.state);}
 ngOnDestroy():void{this.#stop();}
}
@Component({selector:'vyp-ha-list',standalone:true,template:'<ng-content />'})
export class List implements OnChanges,OnDestroy{
 @Input({required:true}) state!:ListState;@Output() readonly pressRequest=new EventEmitter<RowPressEvent>(false);@Output() readonly press=new EventEmitter<RowPressDetail>(false);
 readonly #host=inject<ElementRef<HaList>>(ElementRef).nativeElement;readonly #renderer=inject(Renderer2);readonly #stop=bindCommand(this.#host,this.#renderer,'ha-list-request',this.pressRequest,this.press);
 ngOnChanges():void{this.#renderer.setProperty(this.#host,'state',this.state);}
 ngOnDestroy():void{this.#stop();}
}
