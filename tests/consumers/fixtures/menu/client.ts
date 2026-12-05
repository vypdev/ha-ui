import '@vypdev/ha-ui/theme.css';
import '@vypdev/ha-ui/fonts.css';
import {registerMenu} from '@vypdev/ha-ui/menu';
import {menuState} from '@vypdev/ha-ui/menu-contracts';
registerMenu();
const query=new URLSearchParams(location.search);document.documentElement.dataset.vypHaTheme=query.get('theme')==='dark'?'dark':'light';
const menu=document.createElement('vyp-ha-menu');menu.state=menuState({label:'Application actions',open:query.get('open')!=='0',items:[{id:'0',label:'Edit'},{id:'1',label:'Unavailable',disabled:true},{id:'2',label:'Details',href:'#details'},{id:'3',label:'Remove',danger:true}]});document.getElementById('fixture')!.append(menu);await menu.updateComplete;
await Promise.all([document.fonts.load('400 14px Roboto'),document.fonts.load('500 14px Roboto')]);await document.fonts.ready;document.body.dataset.ready='true';
