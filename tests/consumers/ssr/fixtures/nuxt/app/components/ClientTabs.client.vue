<script setup>
import {ref,shallowRef} from 'vue';
import {Tabs,TextField,TextArea,Menu,Expansion} from '@vypdev/ha-ui-vue';
import {registerTextArea} from '@vypdev/ha-ui/textarea';
import {textAreaState} from '@vypdev/ha-ui/textarea-contracts';
import {registerTabs} from '@vypdev/ha-ui/tabs';

import {registerField} from '@vypdev/ha-ui/field';
import {textFieldState} from '@vypdev/ha-ui/field-contracts';
registerTabs();registerField();registerTextArea();
import {registerMenu} from '@vypdev/ha-ui/menu';
import {registerExpansion} from '@vypdev/ha-ui/expansion';
import {menuState} from '@vypdev/ha-ui/menu-contracts';
import {expansionState} from '@vypdev/ha-ui/expansion-contracts';
registerMenu();registerExpansion();
const menuModel=open=>menuState({label:'SSR application actions',open,items:[{id:'details',label:'SSR details'}]});
const expansionModel=expanded=>expansionState({label:'SSR preferences',expanded});
const barcodeState=textFieldState({label:'Barcode number',inputMode:'numeric'});
const barcode=ref('00012345'),note=ref('Initial\n😀'),noteEvents=ref(0);
const noteState=textAreaState({label:'Notes',required:true,maxLength:1000});
const props=defineProps({initial:{type:Object,required:true}});
const state=shallowRef(props.initial),count=ref(0),mounted=ref(true);
const menuOpen=ref(false),selected=ref(''),expanded=ref(false),transientRequests=ref(0);
function select(event) {
  count.value++;
  state.value={...state.value,selected:event.detail.id};
}
</script>

<template>
  <output aria-label="SSR selected">{{selected}}</output><output aria-label="SSR transient requests">{{transientRequests}}</output>
  <Menu v-if="mounted" id="ssr-menu" :state="menuModel(menuOpen)" @open-request="transientRequests++" @open-change="detail=>menuOpen=detail.open" @select="detail=>selected=detail.id" />
  <Expansion v-if="mounted" id="ssr-expansion" :state="expansionModel(expanded)" @expanded-request="transientRequests++" @expanded-change="detail=>expanded=detail.expanded"><input aria-label="SSR draft" value="SSR draft" /></Expansion>
  <form aria-label="Barcode form"><TextField :state="barcodeState" v-model="barcode" name="barcode" /></form>
  <output aria-label="Multiline requests">{{noteEvents}}</output>
  <form v-if="mounted" aria-label="Multiline form"><TextArea :state="noteState" v-model="note" name="note" :default-value="'Initial\n😀'" @value-request="noteEvents++" /><button type="reset">Reset multiline note</button></form>
  <button type="button" @click="mounted=!mounted">Toggle controls</button>
  <output aria-label="Selection requests">{{count}}</output>
  <Tabs v-if="mounted" :state="state" @selection-request="select">
    <span slot="overview">Household overview</span><span slot="tasks">Household tasks</span>
  </Tabs>
</template>
