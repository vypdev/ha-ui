import {Component,ElementRef,EventEmitter,Input,Output,Renderer2,inject,type OnChanges,type OnDestroy} from '@angular/core';
import {menuRequestDetail,menuSelectDetail,type MenuState,type MenuRequestDetail,type MenuSelectDetail} from '@vypdev/ha-ui/menu-contracts';
import type {HaMenu,MenuRequestEvent,MenuSelectEvent} from '@vypdev/ha-ui/menu';
@Component({selector:'vyp-ha-menu',standalone:true,template:''})
export class Menu implements OnChanges,OnDestroy {
 @Input({required:true}) state!:MenuState;@Output() readonly openRequest=new EventEmitter<MenuRequestEvent>(false);@Output() readonly openChange=new EventEmitter<MenuRequestDetail>(false);@Output() readonly selectRequest=new EventEmitter<MenuSelectEvent>(false);@Output() readonly select=new EventEmitter<MenuSelectDetail>(false);
 readonly #host=inject<ElementRef<HaMenu>>(ElementRef).nativeElement;readonly #renderer=inject(Renderer2);
 readonly #stopOpen=this.#renderer.listen(this.#host,'ha-menu-request',(event:MenuRequestEvent)=>{if(event.composedPath()[0]!==this.#host)return;const detail=menuRequestDetail(event.detail);this.openRequest.emit(event);if(!event.defaultPrevented)this.openChange.emit(detail);});
 readonly #stopSelect=this.#renderer.listen(this.#host,'ha-menu-select',(event:MenuSelectEvent)=>{if(event.composedPath()[0]!==this.#host)return;const detail=menuSelectDetail(event.detail);this.selectRequest.emit(event);if(!event.defaultPrevented)this.select.emit(detail);});
 ngOnChanges():void{this.#renderer.setProperty(this.#host,'state',this.state);}ngOnDestroy():void{this.#stopOpen();this.#stopSelect();}
}
