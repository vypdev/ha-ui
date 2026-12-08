import 'leaflet/dist/leaflet.css';
import './settings-location-map.css';
import {circle,control,divIcon,latLng,map,marker,polygon,polyline,type Circle,type LatLng,type LatLngTuple,
  type LeafletMouseEvent,type Map as LeafletMap,type Marker} from 'leaflet';

export interface ZoneLocation {
  readonly latitude:number;
  readonly longitude:number;
  readonly radius:number;
}

interface CatalogMapState extends ZoneLocation {
  readonly zoomIn:string;
  readonly zoomOut:string;
  readonly onMove?: (latitude:number,longitude:number)=>void;
  readonly resizeLabel:string;
  readonly onResize?: (radius:number)=>void;
}

const tag = 'vyp-catalog-location-map';
export const exampleLocation:ZoneLocation = {latitude:40.4154,longitude:-3.7074,radius:100};

// Synthetic geography around a public square coordinates the visuals, markers and gestures without tiles.
const streets = [
  [[-.035,-.028],[-.016,-.024],[-.005,-.019],[.005,-.006],[.016,.005],[.032,.02]],
  [[-.024,.04],[-.016,.027],[-.013,.009],[-.007,.001],[.001,-.002],[.02,-.005],[.036,-.02]],
  [[-.03,.016],[-.02,.013],[-.008,.016],[.004,.012],[.019,.01],[.035,.007]],
  [[-.026,-.036],[-.017,-.015],[-.013,-.009],[-.003,-.006],[.009,-.01],[.022,-.019]],
  [[-.028,-.007],[-.02,-.003],[-.013,.009],[-.005,.014],[.003,.022],[.012,.03],[.022,.035]],
  [[-.009,-.036],[-.006,-.024],[-.001,-.015],[.001,-.002],[.006,.006],[.012,.015],[.019,.027]],
  [[.013,-.037],[.012,-.025],[.01,-.015],[.009,-.01],[.015,.002],[.022,.012],[.032,.023]],
  [[.027,-.031],[.022,-.019],[.019,-.009],[.024,.006],[.029,.017],[.036,.025]],
  [[-.021,-.021],[-.014,-.018],[-.005,-.01],[-.002,.007],[.004,.012],[.01,.017]],
];

const parks = [
  [[-.021,-.024],[-.015,-.022],[-.014,-.017],[-.019,-.019]],
  [[.002,.008],[.006,.007],[.01,.012],[.008,.018],[.003,.012]],
  [[.016,-.011],[.021,-.014],[.024,-.007],[.019,-.004]],
];

const fixtureCoordinates = (points:number[][]):LatLngTuple[] => points.map(([latitude,longitude])=>
  [exampleLocation.latitude+latitude,exampleLocation.longitude+longitude]);

const radiusDirections = new Map([['ArrowRight',1],['ArrowUp',1],['ArrowLeft',-1],['ArrowDown',-1]]);

class CatalogLocationMap extends HTMLElement {
  #state?:CatalogMapState;
  #map?:LeafletMap;
  #zone?:Circle;
  #home?:Marker;
  #radiusHandle?:Marker;
  #radiusDraft?:number;
  #fitEditor = false;
  #observer = new ResizeObserver(()=>this.#resize());

  set state(value:CatalogMapState) {
    this.#state = value;
    if (!value.onResize) this.#radiusDraft = undefined;
    if (this.isConnected) this.#paint();
  }

  connectedCallback():void {
    if (this.#state) this.#paint();
  }

  disconnectedCallback():void {
    this.#observer.disconnect();
    this.#map?.remove();
    this.#map = undefined;
    this.#radiusHandle = undefined;
    this.#radiusDraft = undefined;
  }

  #paint():void {
    const state = this.#state!;
    const point = latLng(state.latitude,state.longitude);
    if (this.#map) {
      if (!this.#home!.getLatLng().equals(point)) this.#map.panTo(point,{animate:false});
      this.#home!.setLatLng(point);
      this.#zone!.setLatLng(point).setRadius(this.#radiusDraft ?? state.radius);
      const dragging = this.#home!.dragging!;
      if (state.onMove) dragging.enable();
      else dragging.disable();
      this.#syncRadiusHandle();
      return;
    }

    const viewport = map(this,{zoomControl:false,attributionControl:false,scrollWheelZoom:false,
      zoomAnimation:false,fadeAnimation:false,minZoom:3,maxZoom:20}).setView(point,14);
    control.zoom({zoomInTitle:state.zoomIn,zoomOutTitle:state.zoomOut}).addTo(viewport);
    for (const park of parks) polygon(fixtureCoordinates(park),{className:'location-map-park',stroke:false,interactive:false}).addTo(viewport);
    for (const street of streets) polyline(fixtureCoordinates(street),{className:'location-map-road',weight:2,interactive:false}).addTo(viewport);
    this.#zone = circle(point,{radius:state.radius,className:'location-map-zone',weight:2,interactive:false}).addTo(viewport);
    const icon = divIcon({className:'location-map-pin',iconSize:[36,36],
      html:'<svg width="24" height="24" viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M10 20v-6h4v6h5v-8h3L12 3 2 12h3v8z"/></svg>'});
    this.#home = marker(point,{icon,draggable:true,keyboard:false}).addTo(viewport);
    if (!state.onMove) this.#home.dragging!.disable();
    this.#home.on('dragend',()=>this.#move(this.#home!.getLatLng()));
    viewport.on('click',(event:LeafletMouseEvent)=>this.#move(event.latlng));
    this.#map = viewport;
    this.#fitEditor = !!state.onResize;
    this.#resize();
    viewport.on('zoomend',()=>this.#syncRadiusHandle());
    this.#observer.observe(this);
  }

  #resize():void {
    const viewport = this.#map!;
    viewport.invalidateSize({animate:false});
    const size = viewport.getSize();
    if (this.#fitEditor && size.x>0 && size.y>0) {
      this.#fitEditor = false;
      viewport.fitBounds(this.#zone!.getBounds(),{padding:[48,48],maxZoom:17,animate:false});
    }
    this.#syncRadiusHandle();
  }

  #syncRadiusHandle():void {
    const state = this.#state!;
    if (!this.#radiusHandle && state.onResize) this.#attachRadiusHandle();
    const handle = this.#radiusHandle;
    if (!handle) return;
    const element = handle.getElement()!;
    const zone = this.#zone!;
    const center = zone.getLatLng();
    const east = latLng(center.lat,zone.getBounds().getEast());
    const distance = this.#map!.latLngToLayerPoint(center).distanceTo(this.#map!.latLngToLayerPoint(east));
    element.hidden = !state.onResize || distance<12 && !element.matches(':focus-visible');
    if (!element.hidden) handle.dragging!.enable();
    else handle.dragging!.disable();
    element.tabIndex = element.hidden ? -1 : 0;
    element.setAttribute('aria-label',state.resizeLabel);
    const radius = Math.round(zone.getRadius());
    element.setAttribute('aria-valuenow',String(radius));
    element.setAttribute('aria-valuemax',String(Math.max(100000,radius)));
    element.setAttribute('aria-valuetext',String(radius));
    handle.setLatLng(east);
  }

  #attachRadiusHandle():void {
    const zone = this.#zone!;
    const icon = divIcon({className:'location-map-resize-handle',html:'',iconSize:[24,24]});
    const handle = marker(zone.getLatLng(),{icon,draggable:true,keyboard:false,bubblingMouseEvents:false,zIndexOffset:100}).addTo(this.#map!);
    this.#radiusHandle = handle;
    const element = handle.getElement()!;
    element.setAttribute('role','slider');
    element.setAttribute('aria-valuemin','1');
    handle.on('drag',()=>{
      this.#radiusDraft = Math.max(1,zone.getLatLng().distanceTo(handle.getLatLng()));
      zone.setRadius(this.#radiusDraft);
    });
    handle.on('dragend',()=>this.#commitRadius());
    element.addEventListener('keydown',event=>{
      const direction = radiusDirections.get(event.key);
      if (!direction || element.hidden) return;
      event.preventDefault();
      event.stopPropagation();
      this.#radiusDraft = Math.max(1,zone.getRadius()*(1+direction*.1));
      zone.setRadius(this.#radiusDraft);
      this.#syncRadiusHandle();
    });
    element.addEventListener('keyup',event=>{if (radiusDirections.has(event.key)) this.#commitRadius();});
    element.addEventListener('blur',()=>{this.#commitRadius();this.#syncRadiusHandle();});
  }

  #commitRadius():void {
    if (this.#radiusDraft===undefined) return;
    const radius = Math.round(this.#radiusDraft);
    this.#radiusDraft = undefined;
    this.#zone!.setRadius(radius);
    this.#syncRadiusHandle();
    this.#state!.onResize!(radius);
  }

  #move(point:LatLng):void {
    this.#state!.onMove?.(Number(point.lat.toFixed(7)),Number(point.wrap().lng.toFixed(7)));
  }
}

export function registerCatalogLocationMap():void {
  if (!customElements.get(tag)) customElements.define(tag,CatalogLocationMap);
}
