import {navigationState} from '@vypdev/ha-ui/contracts';
import {textAreaState} from '@vypdev/ha-ui/textarea-contracts';
import {menuState} from '@vypdev/ha-ui/menu-contracts';
import {expansionState} from '@vypdev/ha-ui/expansion-contracts';
const serverMenu=menuState({label:'SSR application actions',items:[{id:'details',label:'SSR details'}]});
const serverExpansion=expansionState({label:'SSR preferences'});
import {connection} from 'next/server';
import Boundary from './boundary.jsx';

export default async function Page() {
  await connection();
  const noteState=textAreaState({label:'Notes',maxLength:1000});
  const state=navigationState({kind:'panels',label:'Household sections',selected:'overview',
    items:[{id:'overview',label:'Overview'},{id:'tasks',label:'Tasks'}]});
  return <main data-vyp-ha-context="standalone" data-vyp-ha-theme="light" data-note-limit={noteState.maxLength} data-menu-items={serverMenu.items.length} data-expansion-open={String(serverExpansion.expanded)}><h1>Next.js server shell</h1><Boundary initial={state} /></main>;
}
