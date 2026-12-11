import {describe, expect, it} from 'vitest';
import {initialConfiguration, readTileConfiguration} from '../stories/tile-configuration.js';

describe('the Mosaico example code editor', () => {
  const parse = (patch: Record<string, unknown> = {}) => readTileConfiguration({...initialConfiguration, ...patch}, 'es');

  it('round-trips the default and preserves empty, custom and composed names', () => {
    expect(parse()).toEqual(initialConfiguration);
    expect(parse({name: ''}).name).toBe('');
    expect(parse({name: ['entity', 'device']}).name).toEqual(['entity', 'device']);
    expect(parse({entity: null}).entity).toBeNull();
    expect(parse({icon: 'mdi:flash', color: 'blue', tap: 'toggle', brightness: true, featurePosition: 'inline'})).toMatchObject({
      icon: 'mdi:flash', color: 'blue', tap: 'toggle', brightness: true, featurePosition: 'inline',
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
    expect(parse({entity: 'cover.study', coverOpenClose: true, featurePosition: 'inline'})).toMatchObject({
      entity: 'cover.study', coverOpenClose: true, featurePosition: 'inline',
    });
  });

  it('round-trips cover position independently and preserves feature order', () => {
    const position = {entity: 'cover.study', coverPosition: true, featurePosition: 'inline'};
    expect(parse(position)).toMatchObject(position);
    expect(parse(position)).not.toHaveProperty('coverOpenClose');
    const both = {...position, coverOpenClose: true, firstCoverFeature: 'cover-position'};
    expect(parse(both)).toMatchObject(both);
    expect(parse({coverPosition: false})).toMatchObject({coverPosition: false});
    for (const invalid of [{coverPosition: true}, {entity: 'cover.study', coverPosition: 'yes'},
      {...position, firstCoverFeature: 'cover-open-close'}, {...both, firstCoverFeature: 'none'}]) {
      expect(() => parse(invalid)).toThrow('Invalid tile configuration');
    }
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
    {entity: 'sensor.power', tap: 'toggle'}, {entity: 'sensor.power', brightness: true}, {brightness: 'yes'},
    {entity: 'sensor.power', iconDoubleTap: 'toggle'}, {hold: null},
    {state_content: ['state', 'state']}, {state_content: ['invalid']}, {state_content: null}, {time_format: 'yesterday'},
    {featurePosition: 'top'}, {featurePosition: 'inline'}, {featurePosition: 'inline', vertical: true, brightness: true},
    {coverOpenClose: true}, {entity: 'cover.study', coverOpenClose: 'yes'},
  ])('rejects unsupported field values %j', patch => {
    expect(() => parse(patch)).toThrow();
  });
});
