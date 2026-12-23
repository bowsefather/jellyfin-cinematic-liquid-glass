import test from 'node:test';
import assert from 'node:assert/strict';
import { BITRATE, RANGE, arrange, bySeries, describe, getQualityItems, measure } from '../enhancements/quality.mjs';

const film = (Name, Bitrate, VideoRangeType, more) => ({ Id: Name, Name, ...more, MediaSources: [{ Bitrate, MediaStreams: [{ Type: 'Video', VideoRangeType, VideoRange: VideoRangeType === 'SDR' ? 'SDR' : 'HDR' }] }] });
const films = [film('sdr low', 4e6, 'SDR'), film('dv', 20e6, 'DOVIWithHDR10Plus'), { Id: 'none', Name: 'none' }, film('sdr high', 30e6, 'SDR'), film('hdr10', 25e6, 'HDR10'), film('plus', 9e6, 'HDR10Plus')];
const api = calls => ({ serverId: () => 's', getItems: async (user, query) => { calls.push(query); return { Items: films.map(item => ({ ...item })), TotalRecordCount: films.length }; } });
const names = result => result.Items.map(item => item.Name);

test('sorts by bitrate and by dynamic range, with missing files last either way', async () => {
    const run = (SortBy, SortOrder) => getQualityItems(api([]), 'u', { SortBy, SortOrder, IncludeItemTypes: 'Movie', Fields: 'A' }).then(names);
    assert.deepEqual(await run(BITRATE, 'Descending'), ['sdr high', 'hdr10', 'dv', 'plus', 'sdr low', 'none']);
    assert.deepEqual(await run(BITRATE, 'Ascending'), ['sdr low', 'plus', 'dv', 'hdr10', 'sdr high', 'none']);
    assert.deepEqual(await run(RANGE, 'Descending'), ['dv', 'plus', 'hdr10', 'sdr high', 'sdr low', 'none']);
});

test('filters, counts and pages the arranged list', async () => {
    const query = { SortBy: 'SortName', IncludeItemTypes: 'Movie', Fields: 'A', StartIndex: 1, Limit: 1, jfglRange: 'HDR' };
    const calls = [];
    const result = await getQualityItems(api(calls), 'u', query);
    assert.deepEqual([names(result), result.TotalRecordCount, result.StartIndex], [['hdr10'], 3, 1]);
    assert.equal(calls[0].Limit, undefined);
    assert.equal('jfglRange' in calls[0], false);
    assert.deepEqual(names(await getQualityItems(api([]), 'u', { ...query, StartIndex: 0, Limit: 9, jfglRange: 'DV,SDR' })), ['sdr low', 'dv', 'sdr high']);
});

test('ordinary queries reach the server unchanged', async () => {
    const calls = [];
    await getQualityItems(api(calls), 'u', { SortBy: 'SortName', Limit: 5, StartIndex: 0 });
    assert.deepEqual(calls, [{ SortBy: 'SortName', Limit: 5, StartIndex: 0 }]);
});

test('a series averages its episodes and is HDR when one of them is', () => {
    const found = bySeries([film('1', 4e6, 'SDR', { SeriesId: 'a' }), film('2', 8e6, 'HDR10', { SeriesId: 'a' }), { SeriesId: 'b' }]);
    assert.equal(describe(found.get('a'), true), '6.0 Mbps avg · HDR10');
    assert.equal(found.has('b'), false);
    assert.equal(describe(measure(films[1])), '20 Mbps · Dolby Vision');
    assert.deepEqual(arrange([], { SortBy: RANGE }), []);
});
