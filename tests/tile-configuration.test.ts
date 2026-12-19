import {describe, expect, it} from 'vitest';
import {initialConfiguration, readTileConfiguration} from '../stories/tile-configuration.js';

describe('the Mosaico example code editor', () => {
  const parse = (patch: Record<string, unknown> = {}) => readTileConfiguration({...initialConfiguration, ...patch}, 'es');

  it('round-trips the default and preserves empty, custom and composed names', () => {
    expect(parse()).toEqual(initialConfiguration);
    expect(parse({name: ''}).name).toBe('');
    expect(parse({name: ['entity', 'device']}).name).toEqual(['entity', 'device']);
    expect(parse({entity: null}).entity).toBeNull();
    expect(parse({icon: 'mdi:flash', color: 'blue', tap: 'toggle', features: [{type: 'light-brightness'}],
      featurePosition: 'inline'})).toMatchObject({
      icon: 'mdi:flash', color: 'blue', tap: 'toggle', features: [{type: 'light-brightness'}], featurePosition: 'inline',
    });
    expect(parse({color: '#012345'}).color).toBe('#012345');
  });

  it.each(['null', '[]', '1', '{}'])('rejects invalid structured data %s', invalid => {
    expect(() => readTileConfiguration(invalid, 'en')).toThrow();
  });

  it('round-trips optional actions and omits removed actions from the draft', () => {
    const config = parse({hold: 'more', iconHold: 'none', doubleTap: 'toggle', iconDoubleTap: 'default'});
    expect(config).toMatchObject({hold: 'more', iconHold: 'none', doubleTap: 'toggle', iconDoubleTap: 'default'});
    expect(parse({...config, iconHold: undefined})).not.toHaveProperty('iconHold');
  });

  it('round-trips the cover feature and its inline placement', () => {
    expect(parse({entity: 'cover.study', features: [{type: 'cover-open-close'}], featurePosition: 'inline'})).toMatchObject({
      entity: 'cover.study', features: [{type: 'cover-open-close'}], featurePosition: 'inline',
    });
  });

  it('round-trips cover position independently and preserves feature order and duplicates', () => {
    const position = {entity: 'cover.study', features: [{type: 'cover-position'}], featurePosition: 'inline'};
    expect(parse(position)).toMatchObject(position);
    const both = {...position, features: [{type: 'cover-position'}, {type: 'cover-open-close'}, {type: 'cover-position'}]};
    expect(parse(both)).toMatchObject(both);
    for (const invalid of [{features: [{type: 'cover-position'}]}, {entity: 'cover.study', features: [{type: 'cover-position', controls: 'hue'}]},
      {...both, features: [{type: 'cover-open-close'}, {type: 'missing'}]}]) {
      expect(() => parse(invalid)).toThrow();
    }
  });

  it('accepts the native light feature list with color control modes and repeated entries', () => {
    const features = [{type: 'light-color', controls: 'hue_saturation'}, {type: 'light-color'},
      {type: 'light-color-temp'}, {type: 'light-color-favorites'}, {type: 'toggle'}, {type: 'light-brightness'}];
    expect(parse({features}).features).toEqual(features);
    expect(() => parse({features: [{type: 'light-color', controls: 'invalid'}]})).toThrow();
    expect(() => parse({features: [{type: 'light-brightness', controls: 'hue'}]})).toThrow();
    expect(() => parse({features: Array.from({length: 17}, () => ({type: 'toggle'}))})).toThrow();
    expect(() => parse({features: [null]})).toThrow();
    expect(() => parse({features: [Array.from({length: 1})]})).toThrow();
    expect(() => parse({features: Array.from({length: 1})})).toThrow();
    expect(() => parse({features: [], brightness: false})).toThrow();
  });

  it('migrates saved boolean feature drafts without losing cover order', () => {
    const {features: _features, ...legacy} = initialConfiguration;
    expect(readTileConfiguration({...legacy, brightness: true}, 'en').features).toEqual([{type: 'light-brightness'}]);
    expect(readTileConfiguration({...legacy, entity: 'cover.study', coverOpenClose: true, coverPosition: true,
      firstCoverFeature: 'cover-position'}, 'en').features).toEqual([
      {type: 'cover-position'}, {type: 'cover-open-close'},
    ]);
    expect(() => readTileConfiguration({...legacy, brightness: true, coverPosition: true}, 'en')).toThrow();
  });

  it('round-trips both forms of the timestamp format and ordered state content', () => {
    expect(parse({state_content: 'last_changed', time_format: 'relative'})).toMatchObject({
      state_content: 'last_changed', time_format: 'relative',
    });
    expect(parse({state_content: ['last_updated', 'state'], time_format: {type: 'time', style: 'long'}})).toMatchObject({
      state_content: ['last_updated', 'state'], time_format: {type: 'time', style: 'long'},
    });
    expect(parse({state_content: []}).state_content).toEqual([]);
  });

  it.each([
    {entity: 'light.missing'}, {name: null}, {name: ['room']}, {name: ['entity', 'entity']},
    {name: '\uD800'}, {name: 'x'.repeat(101)}, {name: '\u0000'},
    {icon: 'mdi:missing'}, {color: 'not-a-color'}, {color: undefined},
    {showEntityPicture: 'true'}, {hideState: 0}, {vertical: null}, {tap: 'restart'}, {iconTap: null},
    {entity: 'sensor.power', tap: 'toggle'}, {entity: 'sensor.power', features: [{type: 'light-brightness'}]},
    {features: 'yes'}, {features: [{type: 'missing'}]}, {features: [{type: 'light-color', unexpected: true}]},
    {entity: 'sensor.power', iconDoubleTap: 'toggle'}, {hold: null},
    {state_content: ['state', 'state']}, {state_content: ['invalid']}, {state_content: null}, {time_format: 'yesterday'},
    {featurePosition: 'top'}, {featurePosition: 'inline'}, {featurePosition: 'inline', vertical: true,
      features: [{type: 'light-brightness'}]},
    {features: [{type: 'cover-open-close'}]}, {entity: 'cover.study', features: [{type: 'light-color'}]},
  ])('rejects unsupported field values %j', patch => {
    expect(() => parse(patch)).toThrow();
  });
});
