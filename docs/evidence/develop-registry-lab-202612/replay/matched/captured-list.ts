import {data} from './sample.js';
import type {Device,RegistryFilterCatalog} from './model.js';
export const catalog:RegistryFilterCatalog={areas:[],integrations:[{id:'demo',label:'Demo'},{id:'backup',label:'Backup'}]};
export const rows: readonly Device[] = [{...data,integrationIds:['demo'],integrationIcon:{light:'./demo-list-light.png',dark:'./demo-list-dark.png'}},...[
  {
    "id": "rtl-fixture-1",
    "entityId": "sensor.fixture_1",
    "name": "Back Garden",
    "area": null,
    "temperature": null,
    "integrationIds": [
      "demo"
    ],
    "integrationIcon": {
      "light": "./demo-list-light.png",
      "dark": "./demo-list-dark.png"
    },
    "registration": {
      "kind": "device",
      "originalName": "Back Garden",
      "manufacturer": "",
      "model": "",
      "version": "",
      "enabled": true,
      "labels": []
    }
  },
  {
    "id": "rtl-fixture-2",
    "entityId": "sensor.fixture_2",
    "name": "Backup",
    "area": null,
    "temperature": null,
    "integrationIds": [
      "backup"
    ],
    "integrationIcon": {
      "light": "./backup-list-light.png",
      "dark": "./backup-list-dark.png"
    },
    "registration": {
      "kind": "service",
      "originalName": "Backup",
      "manufacturer": "Home Assistant",
      "model": "Home Assistant Backup",
      "version": "",
      "enabled": true,
      "labels": []
    }
  },
  {
    "id": "rtl-fixture-3",
    "entityId": "sensor.fixture_3",
    "name": "Demo vacuum 0 ground floor",
    "area": null,
    "temperature": null,
    "integrationIds": [
      "demo"
    ],
    "integrationIcon": {
      "light": "./demo-list-light.png",
      "dark": "./demo-list-dark.png"
    },
    "registration": {
      "kind": "device",
      "originalName": "Demo vacuum 0 ground floor",
      "manufacturer": "",
      "model": "",
      "version": "",
      "enabled": true,
      "labels": []
    }
  },
  {
    "id": "rtl-fixture-4",
    "entityId": "sensor.fixture_4",
    "name": "Demo vacuum 1 first floor",
    "area": null,
    "temperature": null,
    "integrationIds": [
      "demo"
    ],
    "integrationIcon": {
      "light": "./demo-list-light.png",
      "dark": "./demo-list-dark.png"
    },
    "registration": {
      "kind": "device",
      "originalName": "Demo vacuum 1 first floor",
      "manufacturer": "",
      "model": "",
      "version": "",
      "enabled": true,
      "labels": []
    }
  },
  {
    "id": "rtl-fixture-5",
    "entityId": "sensor.fixture_5",
    "name": "Demo vacuum 2 second floor",
    "area": null,
    "temperature": null,
    "integrationIds": [
      "demo"
    ],
    "integrationIcon": {
      "light": "./demo-list-light.png",
      "dark": "./demo-list-dark.png"
    },
    "registration": {
      "kind": "device",
      "originalName": "Demo vacuum 2 second floor",
      "manufacturer": "",
      "model": "",
      "version": "",
      "enabled": true,
      "labels": []
    }
  },
  {
    "id": "rtl-fixture-6",
    "entityId": "sensor.fixture_6",
    "name": "Demo vacuum 3 third floor",
    "area": null,
    "temperature": null,
    "integrationIds": [
      "demo"
    ],
    "integrationIcon": {
      "light": "./demo-list-light.png",
      "dark": "./demo-list-dark.png"
    },
    "registration": {
      "kind": "device",
      "originalName": "Demo vacuum 3 third floor",
      "manufacturer": "",
      "model": "",
      "version": "",
      "enabled": true,
      "labels": []
    }
  },
  {
    "id": "rtl-fixture-7",
    "entityId": "sensor.fixture_7",
    "name": "Demo vacuum 4 fourth floor",
    "area": null,
    "temperature": null,
    "integrationIds": [
      "demo"
    ],
    "integrationIcon": {
      "light": "./demo-list-light.png",
      "dark": "./demo-list-dark.png"
    },
    "registration": {
      "kind": "device",
      "originalName": "Demo vacuum 4 fourth floor",
      "manufacturer": "",
      "model": "",
      "version": "",
      "enabled": true,
      "labels": []
    }
  },
  {
    "id": "rtl-fixture-8",
    "entityId": "sensor.fixture_8",
    "name": "Hvac",
    "area": null,
    "temperature": null,
    "integrationIds": [
      "demo"
    ],
    "integrationIcon": {
      "light": "./demo-list-light.png",
      "dark": "./demo-list-dark.png"
    },
    "registration": {
      "kind": "device",
      "originalName": "Hvac",
      "manufacturer": "",
      "model": "",
      "version": "",
      "enabled": true,
      "labels": []
    }
  },
  {
    "id": "rtl-fixture-9",
    "entityId": "sensor.fixture_9",
    "name": "Movement Backyard",
    "area": null,
    "temperature": null,
    "integrationIds": [
      "demo"
    ],
    "integrationIcon": {
      "light": "./demo-list-light.png",
      "dark": "./demo-list-dark.png"
    },
    "registration": {
      "kind": "device",
      "originalName": "Movement Backyard",
      "manufacturer": "",
      "model": "",
      "version": "",
      "enabled": true,
      "labels": []
    }
  },
  {
    "id": "rtl-fixture-10",
    "entityId": "sensor.fixture_10",
    "name": "Text with 1 to 5 characters",
    "area": null,
    "temperature": null,
    "integrationIds": [
      "demo"
    ],
    "integrationIcon": {
      "light": "./demo-list-light.png",
      "dark": "./demo-list-dark.png"
    },
    "registration": {
      "kind": "device",
      "originalName": "Text with 1 to 5 characters",
      "manufacturer": "",
      "model": "",
      "version": "",
      "enabled": true,
      "labels": []
    }
  },
  {
    "id": "rtl-fixture-11",
    "entityId": "sensor.fixture_11",
    "name": "Text with only lower case characters",
    "area": null,
    "temperature": null,
    "integrationIds": [
      "demo"
    ],
    "integrationIcon": {
      "light": "./demo-list-light.png",
      "dark": "./demo-list-dark.png"
    },
    "registration": {
      "kind": "device",
      "originalName": "Text with only lower case characters",
      "manufacturer": "",
      "model": "",
      "version": "",
      "enabled": true,
      "labels": []
    }
  }
]];
