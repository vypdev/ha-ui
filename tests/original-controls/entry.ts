import './upstream/components/progress/ha-progress-bar';
import './upstream/components/ha-slider';
import './upstream/components/ha-toast';
import './upstream/components/ha-settings-row';
import {mdiDotsVertical} from '@mdi/js';
import './upstream/components/ha-tooltip';
import './upstream/components/ha-dropdown';
import './upstream/components/ha-dropdown-item';
import './upstream/components/ha-expansion-panel';
import './upstream/components/chips/ha-assist-chip';
import './upstream/components/chips/ha-filter-chip';
import './upstream/components/chips/ha-input-chip';
import './upstream/components/chips/ha-chip-set';
import './upstream/components/ha-badge';
import './upstream/components/list/ha-list-nav';
import './upstream/components/item/ha-list-item-button';
import 'roboto-fontface/css/roboto/roboto-fontface.css';
import './upstream/components/ha-switch';
import './upstream/components/ha-icon-button';
import './upstream/components/radio/ha-radio-group';
import './upstream/components/radio/ha-radio-option';
import './fixture.css';
import {coreStyles} from './upstream/resources/theme/core.globals';
import {mainStyles} from './upstream/resources/theme/main.globals';
import {typographyStyles} from './upstream/resources/theme/typography.globals';
import {coreColorStyles} from './upstream/resources/theme/color/core.globals';
import {semanticColorStyles,darkSemanticColorStyles} from './upstream/resources/theme/color/semantic.globals';
import {colorStyles,darkColorStyles} from './upstream/resources/theme/color/color.globals';
import {semanticStyles,darkSemanticStyles} from './upstream/resources/theme/semantic.globals';
import {waMainStyles} from './upstream/resources/theme/wa.globals';
import {waColorStyles} from './upstream/resources/theme/color/wa.globals';
const query=new URLSearchParams(location.search),dark=query.get('theme')==='dark',rtl=query.get('dir')==='rtl';
// The live HA 20261125.5 theme resolves these aliases after the pinned original
// styles load. Apply the observed host theme without changing original components.
const liveDarkRgb=dark?'--rgb-primary-text-color:225, 225, 225;--rgb-secondary-text-color:155, 155, 155;--rgb-card-background-color:28, 28, 28;':'';
const sheet=document.createElement('style');sheet.textContent=[coreStyles,mainStyles,typographyStyles,coreColorStyles,semanticColorStyles,colorStyles,semanticStyles,waMainStyles,waColorStyles,...(dark?[darkSemanticColorStyles,darkColorStyles,darkSemanticStyles]:[])].map(value=>value.cssText).join('\n')+`
html{--wa-shadow-l:var(--ha-box-shadow-l);${liveDarkRgb}}
body{margin:0;padding:32px;background:var(--primary-background-color);color:var(--primary-text-color);font:var(--ha-font-weight-normal) var(--ha-font-size-m)/var(--ha-line-height-normal) var(--ha-font-family-body);-webkit-font-smoothing:var(--ha-font-smoothing);-moz-osx-font-smoothing:var(--ha-moz-osx-font-smoothing)}
#fixture{display:flex;align-items:center;width:296px;min-height:44px;background:var(--card-background-color);position:relative}
`;
document.head.append(sheet);document.documentElement.dir=rtl?'rtl':'ltr';document.documentElement.style.direction=rtl?'rtl':'ltr';
if(query.get('family')==='toast'){
 const toast=document.createElement('ha-toast');toast.labelText='Settings saved';toast.timeoutMs=0;
 document.getElementById('fixture')!.append(toast);await toast.show();
}else if(query.get('family')==='slider'){
 const slider=document.createElement('ha-slider');slider.accessibleLabel='Brightness';slider.withTooltip=false;
 document.getElementById('fixture')!.append(slider);await slider.updateComplete;
}else if(query.get('family')==='chip'||query.get('family')==='badge'){
 const host=document.createElement(query.get('family')==='chip'?'ha-assist-chip':'ha-badge');host.textContent='Living room';document.getElementById('fixture')!.append(host);await host.updateComplete;
}else if(query.get('family')==='menu'){
 const dropdown=document.createElement('ha-dropdown'),trigger=document.createElement('ha-icon-button');
 trigger.slot='trigger';trigger.label='Application actions';trigger.path=mdiDotsVertical;dropdown.append(trigger);
 for(const [index,label]of ['Edit','Unavailable','Details','Remove'].entries()){const item=document.createElement('ha-dropdown-item');item.value=String(index);item.textContent=label;item.disabled=index===1;if(index===2)item.href='#details';if(index===3)item.variant='danger';dropdown.append(item);}
 document.getElementById('fixture')!.append(dropdown);await dropdown.updateComplete;await trigger.updateComplete;await Promise.all([...dropdown.querySelectorAll('ha-dropdown-item')].map(item=>item.updateComplete));dropdown.open=query.get('open')!=='0';await dropdown.updateComplete;
}else if(query.get('family')==='expansion'){
 const fixture=document.getElementById('fixture')!;fixture.style.display='block';const panel=document.createElement('ha-expansion-panel');panel.header='Advanced preferences';panel.secondary='Application-owned controls';panel.expanded=query.get('expanded')==='1';panel.outlined=query.get('outlined')==='1';panel.leftChevron=query.get('leftChevron')==='1';const content=document.createElement('p');content.textContent='Application-owned content';panel.append(content);fixture.append(panel);await panel.updateComplete;
}else if(query.get('family')==='tooltip'){
 const fixture=document.getElementById('fixture')!;fixture.style.marginTop='96px';
 const anchor=document.createElement('button');anchor.type='button';anchor.textContent='More information';anchor.id='tooltip-anchor';fixture.append(anchor);
 const tooltip=document.createElement('ha-tooltip');tooltip.for='tooltip-anchor';tooltip.textContent=query.get('content')??'Additional information';fixture.append(tooltip);await tooltip.updateComplete;tooltip.open=true;await tooltip.updateComplete;
 await new Promise<void>(done=>requestAnimationFrame(()=>requestAnimationFrame(()=>done())));
}else if(query.get('family')==='interactive-row'||query.get('family')==='list'){
 const fixture=document.getElementById('fixture')!;fixture.style.display='block';
 const list=document.createElement('ha-list-nav');list.ariaLabel='Configuration';
 for(const [index,label]of ['General','Automations','Areas'].entries()){const row=document.createElement('ha-list-item-button');row.headline=label;row.supportingText='Configure this application';row.href='#item-'+index;row.disabled=index===1;list.append(row);}
 fixture.append(list);await list.updateComplete;await Promise.all([...list.querySelectorAll('ha-list-item-button')].map(row=>row.updateComplete));
}else if(query.get('family')==='icon-button'){
 const component=document.createElement('ha-icon-button');component.label=query.get('label')??'Add item';component.path='M19 11H13V5H11V11H5V13H11V19H13V13H19Z';component.disabled=query.get('disabled')==='1';component.selected=query.get('selected')==='1';document.getElementById('fixture')!.append(component);await component.updateComplete;await component.shadowRoot!.querySelector('ha-button')!.updateComplete;
}else if(query.get('family')==='radio'||query.get('family')==='radio-group'){
 if(query.get('family')==='radio'){
  const component=document.createElement('ha-radio-option');component.textContent=query.get('label')??'Notify household';component.value='notify';component.checked=query.get('checked')==='1';component.disabled=query.get('disabled')==='1';document.getElementById('fixture')!.append(component);await component.updateComplete;
 }else{
  const component=document.createElement('ha-radio-group');component.label=query.get('label')??'Notification mode';component.name='mode';component.value=query.get('value')??'';component.required=query.get('required')==='1';component.disabled=query.get('disabled')==='1';component.orientation=query.get('orientation')==='horizontal'?'horizontal':'vertical';component.hint=query.get('hint')??'';
  for(const [value,label] of [['off','Off'],['mentions','Mentions only'],['all','All updates']]){const option=document.createElement('ha-radio-option');option.value=value;option.textContent=label;option.disabled=query.get('disabledOption')===value;component.append(option);}
  document.getElementById('fixture')!.append(component);await component.updateComplete;await Promise.all([...component.querySelectorAll('ha-radio-option')].map(radio=>radio.updateComplete));await new Promise<void>(done=>requestAnimationFrame(()=>requestAnimationFrame(()=>done())));await Promise.all([...component.querySelectorAll('ha-radio-option')].map(radio=>radio.updateComplete));
 }
}else{
 const component=document.createElement('ha-switch');component.textContent=query.get('label')??'Notify household';component.checked=query.get('checked')==='1';component.disabled=query.get('disabled')==='1';component.required=query.get('required')==='1';component.hint=query.get('hint')??'';component.haptic=false;document.getElementById('fixture')!.append(component);await component.updateComplete;
}
await document.fonts.load('400 14px Roboto');await document.fonts.load('500 14px Roboto');await document.fonts.load('400 14px Noto','إعدادات');await document.fonts.ready;
document.body.dataset.ready='true';
