<script setup>
import '@vypdev/ha-ui/theme.css';
import '@vypdev/ha-ui/fonts.css';
import {navigationState} from '@vypdev/ha-ui/contracts';
import {textAreaState} from '@vypdev/ha-ui/textarea-contracts';
import {menuState} from '@vypdev/ha-ui/menu-contracts';
import {expansionState} from '@vypdev/ha-ui/expansion-contracts';
const serverMenu=menuState({label:'SSR application actions',items:[{id:'details',label:'SSR details'}]});
const serverExpansion=expansionState({label:'SSR preferences'});

const noteState=textAreaState({label:'Notes',maxLength:1000});
const initial=navigationState({kind:'panels',label:'Household sections',selected:'overview',
  items:[{id:'overview',label:'Overview'},{id:'tasks',label:'Tasks'}]});
</script>

<template>
  <main data-vyp-ha-context="standalone" data-vyp-ha-theme="light" :data-note-limit="noteState.maxLength" :data-menu-items="serverMenu.items.length" :data-expansion-open="String(serverExpansion.expanded)">
    <h1>Nuxt server shell</h1>
    <ClientOnly>
      <ClientTabs :initial="initial" />
      <template #fallback><p data-client-fallback>Loading household controls…</p></template>
    </ClientOnly>
  </main>
</template>
