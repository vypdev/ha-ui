import {Component,ElementRef,Input,Renderer2,inject,type OnChanges} from '@angular/core';
import type {SettingsSectionState,FormRowState,PageActionsState} from '@vypdev/ha-ui/settings-contracts';
import type {HaSettingsSection,HaFormRow,HaPageActions} from '@vypdev/ha-ui/settings';
@Component({selector:'vyp-ha-settings-section',standalone:true,template:'<ng-content />'})
export class SettingsSection implements OnChanges{
 @Input({required:true}) state!:SettingsSectionState;
 readonly #host=inject<ElementRef<HaSettingsSection>>(ElementRef).nativeElement;readonly #renderer=inject(Renderer2);
 ngOnChanges():void{this.#renderer.setProperty(this.#host,'state',this.state);}
}
@Component({selector:'vyp-ha-form-row',standalone:true,template:'<ng-content />'})
export class FormRow implements OnChanges{
 @Input({required:true}) state!:FormRowState;
 readonly #host=inject<ElementRef<HaFormRow>>(ElementRef).nativeElement;readonly #renderer=inject(Renderer2);
 ngOnChanges():void{this.#renderer.setProperty(this.#host,'state',this.state);}
}
@Component({selector:'vyp-ha-page-actions',standalone:true,template:'<ng-content />'})
export class PageActions implements OnChanges{
 @Input({required:true}) state!:PageActionsState;
 readonly #host=inject<ElementRef<HaPageActions>>(ElementRef).nativeElement;readonly #renderer=inject(Renderer2);
 ngOnChanges():void{this.#renderer.setProperty(this.#host,'state',this.state);}
}
