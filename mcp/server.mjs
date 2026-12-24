#!/usr/bin/env node
/**
 * WK-DataProc Headless MCP Server (v6.16.1)
 * Zero-dependency JSON-RPC 2.0 stdio MCP Server exposing 6 compact tools
 * to operate WK-DataProc's core electrochemical/materials curve engine.
 */

import readline from 'node:readline';
import { DataProcSession } from '../core/dataproc-core.mjs';

const SERVER_INFO = { name: 'wk-dataproc', version: '6.16.1' };
const PROTOCOL_VERSION = '2024-11-05';
const session = new DataProcSession();

const TOOLS = [
  {
    name: 'wkdp_load',
    description: 'Load a CSV/TXT/TSV curve file or .wkdp project into WK-DataProc headless session (or import raw delimited text).',
    inputSchema: {
      type: 'object',
      properties: {
        filePath: { type: 'string', description: 'Absolute path to CSV/TXT/TSV or .wkdp file' },
        text: { type: 'string', description: 'Raw delimited text (optional alternative to filePath)' },
        fileName: { type: 'string', description: 'Optional dataset name when importing text' },
        overwrite: { type: 'boolean', description: 'Overwrite current dataset (default false: create new tab)' }
      }
    }
  },
  {
    name: 'wkdp_edit',
    description: 'Edit curves (erase, smooth, peakshift, move, baseline, undo) with automatic cascade sync to peaks, sigma, LOD, and error bars.',
    inputSchema: {
      type: 'object',
      required: ['action'],
      properties: {
        action: { type: 'string', enum: ['erase', 'smooth', 'upsample', 'peakshift', 'move', 'baseline', 'undo'] },
        series: { description: 'Series name, index, array of names/indices, "all", or "real"' },
        xMin: { type: 'number' }, xMax: { type: 'number' },
        method: { type: 'string', description: 'erase: hermite|linear|poly2; smooth: gaussian|moving|sg|akima' },
        windowSize: { type: 'number' }, iterations: { type: 'number' }, densifyFactor: { type: 'number' },
        shiftX: { type: 'number' }, dx: { type: 'number' }, dy: { type: 'number' }, featherPts: { type: 'number' },
        targetY: { type: 'number' }, model: { type: 'string', description: 'baseline: smooth|linear|poly2|poly3' },
        strengthPct: { type: 'number' }, protectMode: { type: 'string', enum: ['shift', 'lock'] },
        excludeZones: { type: 'array', items: { type: 'object', properties: { xMin: { type: 'number' }, xMax: { type: 'number' } } } }
      }
    }
  },
  {
    name: 'wkdp_analyze',
    description: 'Run peak finding (find_peaks), blank sigma (calc_sigma), LOD linear fit (calc_lod), or error-bar Mean±SD/RSD (calc_errbar).',
    inputSchema: {
      type: 'object',
      required: ['task'],
      properties: {
        task: { type: 'string', enum: ['find_peaks', 'calc_sigma', 'calc_lod', 'calc_errbar'] },
        series: { description: 'Series selector ("all", "real", name, or array)' },
        xMin: { type: 'number' }, xMax: { type: 'number' },
        groupName: { type: 'string' }, replaceExisting: { type: 'boolean' },
        saveName: { type: 'string' }, unit: { type: 'string' },
        sigma: { type: 'number' }, factor: { type: 'number' }, concUnit: { type: 'string' },
        fromPeakStats: { type: 'boolean' },
        scale: { type: 'number', description: 'calc_errbar Y scale (1, 1e6 for uA, 1e3 for mA)' },
        yUnit: { type: 'string' }
      }
    }
  },
  {
    name: 'wkdp_simulate',
    description: 'Generate or selectively overwrite [平行] perturbation curves for chosen base series with automatic cascade sync.',
    inputSchema: {
      type: 'object',
      properties: {
        series: { description: 'Base series selector ("real", name, or array)' },
        count: { type: 'number', description: 'Curves per base series (1-20)' },
        overwrite: { type: 'boolean', description: 'Overwrite existing [平行] curves of selected base series only' },
        peakRsdPct: { type: 'number' }, shiftXMax: { type: 'number' }, peakShapePct: { type: 'number', description: 'Peak shape variation 0-15% (default 3.0)' }, baseSepPct: { type: 'number', description: 'Continuous bounded low-frequency baseline separation 0-5% (default 0.8)' }, baseNoisePct: { type: 'number', description: 'Alias for baseSepPct' },
        zones: { type: 'array', items: { type: 'object', properties: { xMin: { type: 'number' }, xMax: { type: 'number' } } } }
      }
    }
  },
  {
    name: 'wkdp_export',
    description: 'Export processed data (.xlsx/.wkdp/.csv/.txt/origin_errbar) or fast headless plots (.svg vector / .png 2x HD raster for curve, lod, or errbar views; supports single-process batch perSeries export).',
    inputSchema: {
      type: 'object',
      required: ['outputPath'],
      properties: {
        outputPath: { type: 'string', description: 'Absolute output file path (or output directory when perSeries=true)' },
        format: { type: 'string', enum: ['xlsx', 'wkdp', 'csv', 'txt', 'origin_errbar', 'svg', 'png'], description: 'Default xlsx; use svg/png for fast headless plot export' },
        scope: { type: 'string', enum: ['edited', 'original'], description: 'Default edited' },
        view: { type: 'string', enum: ['curve', 'lod', 'errbar'], description: 'Plot view for svg/png (default curve)' },
        series: { description: 'Series selector for curve plot ("visible", "all", "real", "sim", name, index, or array)' },
        perSeries: { type: 'boolean', description: 'Batch export one svg/png per matched series into outputPath directory in a single pass' },
        width: { type: 'number', description: 'Logical SVG width in px (default 812)' },
        height: { type: 'number', description: 'Logical SVG height in px (default 705)' },
        scale: { type: 'number', description: 'PNG DPR multiplier (default 2 -> 1624x1410 px)' },
        title: { type: 'string' }, xLabel: { type: 'string' }, yLabel: { type: 'string' },
        xRange: { type: 'array', items: { type: 'number' } }, yRange: { type: 'array', items: { type: 'number' } },
        showLegend: { type: 'boolean' }, showPeaks: { type: 'boolean' }, showOrig: { type: 'boolean' }, showPoints: { type: 'boolean' }
      }
    }
  },
  {
    name: 'wkdp_inspect',
    description: 'Inspect current session summary, peakStats, sigmaPoints, lodFit, or errBar table.',
    inputSchema: {
      type: 'object',
      properties: {
        target: { type: 'string', enum: ['summary', 'peaks', 'sigma', 'lod', 'errbar'], description: 'Default summary' }
      }
    }
  }
];

function handleToolCall(name, args = {}) {
  switch (name) {
    case 'wkdp_load':
      if (args.filePath) return session.loadFile(args.filePath, args);
      if (args.text) return session.importDelimitedText(args.text, args.fileName || 'pasted.tsv', Boolean(args.overwrite));
      throw new Error('Provide either filePath or text.');
    case 'wkdp_edit':
      return session.edit(args);
    case 'wkdp_analyze':
      return session.analyze(args);
    case 'wkdp_simulate':
      return session.simulate(args);
    case 'wkdp_export':
      return session.exportFile(args.outputPath, args.format || 'xlsx', args.scope || 'edited', args);
    case 'wkdp_inspect': {
      const target = args.target || 'summary';
      const ds = session.activeDs;
      if (target === 'summary') return session.getSummary();
      if (target === 'peaks') return { count: ds?.state.peakStats.length || 0, peaks: (ds?.state.peakStats || []).map(r => ({ group: r.groupName, series: ds.state.series[r.seriesIdx]?.name, x: r.xStr, y: r.yStr, row: r.rowIdx + 1 })) };
      if (target === 'sigma') return { count: ds?.state.sigmaPoints.length || 0, savedSigmas: session.savedSigmas };
      if (target === 'lod') return { fit: session.lodFitResult, concUnit: session.lodConcUnit, rows: session.lodRows };
      if (target === 'errbar') return { yUnit: session.errBarYUnit, rows: session.inspectErrBar() };
      throw new Error(`Unknown inspect target: ${target}`);
    }
    default:
      throw new Error(`Unknown tool: ${name}`);
  }
}

function send(obj) {
  process.stdout.write(JSON.stringify(obj) + '\n');
}

const rl = readline.createInterface({ input: process.stdin, crlfDelay: Infinity });
rl.on('line', line => {
  const trimmed = line.trim();
  if (!trimmed) return;
  let req;
  try { req = JSON.parse(trimmed); } catch { return; }
  const { id, method, params } = req;

  if (method === 'notifications/initialized') return;
  if (method === 'initialize') {
    send({
      jsonrpc: '2.0', id,
      result: { protocolVersion: PROTOCOL_VERSION, capabilities: { tools: {} }, serverInfo: SERVER_INFO }
    });
    return;
  }
  if (method === 'ping') {
    send({ jsonrpc: '2.0', id, result: {} });
    return;
  }
  if (method === 'tools/list') {
    send({ jsonrpc: '2.0', id, result: { tools: TOOLS } });
    return;
  }
  if (method === 'tools/call') {
    try {
      const out = handleToolCall(params?.name, params?.arguments || {});
      send({ jsonrpc: '2.0', id, result: { content: [{ type: 'text', text: JSON.stringify(out, null, 2) }] } });
    } catch (err) {
      send({ jsonrpc: '2.0', id, result: { isError: true, content: [{ type: 'text', text: `Error: ${err.message}` }] } });
    }
    return;
  }
  if (id !== undefined) {
    send({ jsonrpc: '2.0', id, error: { code: -32601, message: `Method not found: ${method}` } });
  }
});
