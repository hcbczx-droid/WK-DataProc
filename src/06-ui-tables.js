    /* =========================================================================
       SECTION 8: 4-TAB REALTIME TABLES (曲线 / 峰统计 / σ / LOD) & UI BINDINGS
       ========================================================================= */
    const dom = {
      fileInput: document.getElementById('fileInput'),
      projectFileInput: document.getElementById('projectFileInput'),
      importDsFileInput: document.getElementById('importDsFileInput'),
      miImportDsFromProject: document.getElementById('miImportDsFromProject'),
      miNewWindow: document.getElementById('miNewWindow'),
      importDsModal: document.getElementById('importDsModal'), importDsModalTitle: document.getElementById('importDsModalTitle'), importDsSourceHint: document.getElementById('importDsSourceHint'), importDsFilterInput: document.getElementById('importDsFilterInput'), importDsCheckList: document.getElementById('importDsCheckList'), btnCloseImportDsModal: document.getElementById('btnCloseImportDsModal'), btnImportDsAll: document.getElementById('btnImportDsAll'), btnImportDsNone: document.getElementById('btnImportDsNone'), btnCancelImportDs: document.getElementById('btnCancelImportDs'), btnConfirmImportDs: document.getElementById('btnConfirmImportDs'),
      sigmaJsonInput: document.getElementById('sigmaJsonInput'),
      ddImport: document.getElementById('ddImport'), ddSave: document.getElementById('ddSave'), btnSaveMenu: document.getElementById('btnSaveMenu'),
      ddExport: document.getElementById('ddExport'), btnExportMenu: document.getElementById('btnExportMenu'),
      miImportFile: document.getElementById('miImportFile'), miOpenPaste: document.getElementById('miOpenPaste'), miOpenProject: document.getElementById('miOpenProject'), miLoadDemo: document.getElementById('miLoadDemo'),
      miSaveProject: document.getElementById('miSaveProject'), miSaveProjectAs: document.getElementById('miSaveProjectAs'), miRestoreDraft: document.getElementById('miRestoreDraft'),
      miExportXlsx: document.getElementById('miExportXlsx'), miExportCsv: document.getElementById('miExportCsv'), miExportTxt: document.getElementById('miExportTxt'), miExportPng: document.getElementById('miExportPng'),
      datasetTabs: document.getElementById('datasetTabs'), btnNewDataset: document.getElementById('btnNewDataset'), btnPasteDataset: document.getElementById('btnPasteDataset'),
      dsCtxMenu: document.getElementById('dsCtxMenu'), ctxDsRename: document.getElementById('ctxDsRename'), ctxDsDuplicate: document.getElementById('ctxDsDuplicate'), ctxDsCopy: document.getElementById('ctxDsCopy'), ctxDsPaste: document.getElementById('ctxDsPaste'), ctxDsToggleRef: document.getElementById('ctxDsToggleRef'), ctxDsDelete: document.getElementById('ctxDsDelete'),
      rowPasteOverwrite: document.getElementById('rowPasteOverwrite'), chkPasteOverwrite: document.getElementById('chkPasteOverwrite'),
      rowExpAllDatasets: document.getElementById('rowExpAllDatasets'), chkExpAllDatasets: document.getElementById('chkExpAllDatasets'), lblExpAllDatasets: document.getElementById('lblExpAllDatasets'),
      miCopyAllEdited: document.getElementById('miCopyAllEdited'), miCopyActiveXY: document.getElementById('miCopyActiveXY'),
      btnUndo: document.getElementById('btnUndo'), btnRedo: document.getElementById('btnRedo'), btnResetData: document.getElementById('btnResetData'), btnToggleLeft: document.getElementById('btnToggleLeft'), btnToggleTable: document.getElementById('btnToggleTable'),
      sidebarLeft: document.getElementById('sidebarLeft'), sidebarRight: document.getElementById('sidebarRight'), resizerLeft: document.getElementById('resizerLeft'), resizerRight: document.getElementById('resizerRight'), canvasWrap: document.getElementById('canvasWrap'),

      selLayoutMode: document.getElementById('selLayoutMode'), manualColBox: document.getElementById('manualColBox'), selXCol: document.getElementById('selXCol'), selYCol: document.getElementById('selYCol'),
      seriesListBox: document.getElementById('seriesListBox'), seriesList: document.getElementById('seriesList'), seriesCountBadge: document.getElementById('seriesCountBadge'), archivedSeriesWrap: document.getElementById('archivedSeriesWrap'), archivedSeriesTitle: document.getElementById('archivedSeriesTitle'), archivedSeriesList: document.getElementById('archivedSeriesList'), btnRestoreAllArchived: document.getElementById('btnRestoreAllArchived'),
      btnCopySeries: document.getElementById('btnCopySeries'), btnPasteSeries: document.getElementById('btnPasteSeries'), btnDeleteSeries: document.getElementById('btnDeleteSeries'),
      lblActiveSeriesHist: document.getElementById('lblActiveSeriesHist'), btnUndoActiveSeries: document.getElementById('btnUndoActiveSeries'), btnRedoActiveSeries: document.getElementById('btnRedoActiveSeries'),
      seriesCtxMenu: document.getElementById('seriesCtxMenu'), ctxSeriesCopy: document.getElementById('ctxSeriesCopy'), ctxSeriesPaste: document.getElementById('ctxSeriesPaste'), ctxSeriesRename: document.getElementById('ctxSeriesRename'), ctxSeriesUndo: document.getElementById('ctxSeriesUndo'), ctxSeriesRedo: document.getElementById('ctxSeriesRedo'), ctxSeriesArchive: document.getElementById('ctxSeriesArchive'), ctxSeriesDelete: document.getElementById('ctxSeriesDelete'),
      btnTblAddRow: document.getElementById('btnTblAddRow'), btnTblCopy: document.getElementById('btnTblCopy'), btnTblPaste: document.getElementById('btnTblPaste'), btnTblDelete: document.getElementById('btnTblDelete'), btnShowAllSeries: document.getElementById('btnShowAllSeries'), btnHideAllSeries: document.getElementById('btnHideAllSeries'),

      panelWorkMode: document.getElementById('panelWorkMode'),
      tabEditGroup: document.getElementById('tabEditGroup'), tabStatGroup: document.getElementById('tabStatGroup'), tabCalcGroup: document.getElementById('tabCalcGroup'),
      editModesGrid: document.getElementById('editModesGrid'), statModesGrid: document.getElementById('statModesGrid'), calcModesGrid: document.getElementById('calcModesGrid'),
      modeBtns: Array.from(document.querySelectorAll('.mode-btn')), modeHint: document.getElementById('modeHint'),

      panelPeakToolsNav: document.getElementById('panelPeakToolsNav'), peakSubBtns: Array.from(document.querySelectorAll('[data-peak-sub]')),
      panelAdjustToolsNav: document.getElementById('panelAdjustToolsNav'), adjustSubBtns: Array.from(document.querySelectorAll('[data-adjust-sub]')),
      panelPeakReshapeOpts: document.getElementById('panelPeakReshapeOpts'),
      panelPeakTiltOpts: document.getElementById('panelPeakTiltOpts'), selPeakTiltScope: document.getElementById('selPeakTiltScope'), rngPeakTiltPos: document.getElementById('rngPeakTiltPos'), lblPeakTiltPos: document.getElementById('lblPeakTiltPos'), selPeakTiltDensify: document.getElementById('selPeakTiltDensify'), btnPeakTiltCenter: document.getElementById('btnPeakTiltCenter'), btnClearPeakTiltSel: document.getElementById('btnClearPeakTiltSel'),
      panelPeakSymOpts: document.getElementById('panelPeakSymOpts'), selPeakSymScope: document.getElementById('selPeakSymScope'), rngPeakSymFwhm: document.getElementById('rngPeakSymFwhm'), lblPeakSymFwhm: document.getElementById('lblPeakSymFwhm'), rngPeakSymSkew: document.getElementById('rngPeakSymSkew'), lblPeakSymSkew: document.getElementById('lblPeakSymSkew'), rngPeakSymRipple: document.getElementById('rngPeakSymRipple'), lblPeakSymRipple: document.getElementById('lblPeakSymRipple'), chkPeakSymGrad: document.getElementById('chkPeakSymGrad'), btnPeakSymReseed: document.getElementById('btnPeakSymReseed'), btnPeakSymReset: document.getElementById('btnPeakSymReset'), btnClearPeakSymSel: document.getElementById('btnClearPeakSymSel'),
      panelEraseOpts: document.getElementById('panelEraseOpts'), interpMethodBtns: Array.from(document.querySelectorAll('[data-interp-method]')), numAnchorSpan: document.getElementById('numAnchorSpan'), chkKeepNoise: document.getElementById('chkKeepNoise'),
      panelSmoothOpts: document.getElementById('panelSmoothOpts'), selSmoothScope: document.getElementById('selSmoothScope'), smoothMethodBtns: Array.from(document.querySelectorAll('[data-smooth-method]')), smoothWinWrap: document.getElementById('smoothWinWrap'), smoothIterWrap: document.getElementById('smoothIterWrap'), smoothFilletWrap: document.getElementById('smoothFilletWrap'), rngSmoothFillet: document.getElementById('rngSmoothFillet'), lblSmoothFillet: document.getElementById('lblSmoothFillet'), rngSmoothWin: document.getElementById('rngSmoothWin'), lblSmoothWin: document.getElementById('lblSmoothWin'), numSmoothIter: document.getElementById('numSmoothIter'), selSmoothDensify: document.getElementById('selSmoothDensify'), smoothUpsampleBtns: document.getElementById('smoothUpsampleBtns'), btnUpsampleActive: document.getElementById('btnUpsampleActive'), btnUpsampleVisible: document.getElementById('btnUpsampleVisible'),
      panelPeakShiftOpts: document.getElementById('panelPeakShiftOpts'), peakShiftMultiBtns: Array.from(document.querySelectorAll('[data-peak-shift-multi]')), selPeakShiftScope: document.getElementById('selPeakShiftScope'), peakBaseBtns: Array.from(document.querySelectorAll('[data-peak-base]')), peakShiftZoneWrap: document.getElementById('peakShiftZoneWrap'), lblPeakShiftZoneCnt: document.getElementById('lblPeakShiftZoneCnt'), peakShiftZoneList: document.getElementById('peakShiftZoneList'), numPeakShiftX: document.getElementById('numPeakShiftX'), btnApplyPeakShift: document.getElementById('btnApplyPeakShift'), btnClearPeakSel: document.getElementById('btnClearPeakSel'),
      panelMoveOpts: document.getElementById('panelMoveOpts'), selMoveCurveScope: document.getElementById('selMoveCurveScope'), moveAxisBtns: Array.from(document.querySelectorAll('[data-move-axis]')),
      panelMergeOpts: document.getElementById('panelMergeOpts'), btnClearMergeSegs: document.getElementById('btnClearMergeSegs'), mergeSegList: document.getElementById('mergeSegList'), mergeEditSegWrap: document.getElementById('mergeEditSegWrap'), lblMergeActiveSeg: document.getElementById('lblMergeActiveSeg'), btnResetMergeSegOffset: document.getElementById('btnResetMergeSegOffset'), mergeYModeBtns: Array.from(document.querySelectorAll('[data-merge-ymode]')), numMergeSegDy: document.getElementById('numMergeSegDy'), chkMergeAllowX: document.getElementById('chkMergeAllowX'), mergeSegDxRow: document.getElementById('mergeSegDxRow'), numMergeSegDx: document.getElementById('numMergeSegDx'), mergeSmoothBtns: Array.from(document.querySelectorAll('[data-merge-smooth]')), mergeBlendWrap: document.getElementById('mergeBlendWrap'), rngMergeBlendW: document.getElementById('rngMergeBlendW'), lblMergeBlendW: document.getElementById('lblMergeBlendW'), chkMergeIsolate: document.getElementById('chkMergeIsolate'), txtMergeOutName: document.getElementById('txtMergeOutName'), selMergeTargetDs: document.getElementById('selMergeTargetDs'), selMergeOtherAct: document.getElementById('selMergeOtherAct'), btnConfirmMerge: document.getElementById('btnConfirmMerge'), rngCompressScale: document.getElementById('rngCompressScale'), lblCompressScale: document.getElementById('lblCompressScale'), btnApplyCompress: document.getElementById('btnApplyCompress'), numTargetBaseY: document.getElementById('numTargetBaseY'), btnPickBaseY: document.getElementById('btnPickBaseY'), btnAlignBaseY: document.getElementById('btnAlignBaseY'), btnClearMoveSel: document.getElementById('btnClearMoveSel'), numMoveDx: document.getElementById('numMoveDx'), numMoveDy: document.getElementById('numMoveDy'), btnApplyMove: document.getElementById('btnApplyMove'),
      panelBrushOpts: document.getElementById('panelBrushOpts'), brushModeBtns: Array.from(document.querySelectorAll('[data-brush-mode]')), brushScaleWrap: document.getElementById('brushScaleWrap'), brushFitWrap: document.getElementById('brushFitWrap'), brushFreeWrap: document.getElementById('brushFreeWrap'), selBrushScaleScope: document.getElementById('selBrushScaleScope'), rngBrushScalePct: document.getElementById('rngBrushScalePct'), lblBrushScalePct: document.getElementById('lblBrushScalePct'), numBrushTargetPeakY: document.getElementById('numBrushTargetPeakY'), btnApplyBrushTargetY: document.getElementById('btnApplyBrushTargetY'), btnClearBrushSel: document.getElementById('btnClearBrushSel'), selBrushFitRef: document.getElementById('selBrushFitRef'), rngBrushFitStrength: document.getElementById('rngBrushFitStrength'), lblBrushFitStrength: document.getElementById('lblBrushFitStrength'), btnApplyBrushFit100: document.getElementById('btnApplyBrushFit100'), btnClearBrushFitSel: document.getElementById('btnClearBrushFitSel'), rngBrushRadius: document.getElementById('rngBrushRadius'), lblBrushRadius: document.getElementById('lblBrushRadius'), brushKernelBtns: Array.from(document.querySelectorAll('[data-brush-kernel]')), selGlobalBrushScope: document.getElementById('selGlobalBrushScope'), numGlobalBrushPeakX: document.getElementById('numGlobalBrushPeakX'), btnGlobalBrushPickX: document.getElementById('btnGlobalBrushPickX'), btnGlobalBrushClearX: document.getElementById('btnGlobalBrushClearX'), numGlobalBrushBaseY: document.getElementById('numGlobalBrushBaseY'), btnGlobalBrushPickY: document.getElementById('btnGlobalBrushPickY'), btnGlobalBrushAutoY: document.getElementById('btnGlobalBrushAutoY'), rngGlobalBrushSteep: document.getElementById('rngGlobalBrushSteep'), lblGlobalBrushSteep: document.getElementById('lblGlobalBrushSteep'), rngGlobalBrushOuter: document.getElementById('rngGlobalBrushOuter'), lblGlobalBrushOuter: document.getElementById('lblGlobalBrushOuter'), selGlobalBrushDensify: document.getElementById('selGlobalBrushDensify'),
      panelBaselineOpts: document.getElementById('panelBaselineOpts'), blModeBtns: Array.from(document.querySelectorAll('[data-bl-mode]')), blWholeWrap: document.getElementById('blWholeWrap'), blRegionWrap: document.getElementById('blRegionWrap'), blRegionSubBtns: Array.from(document.querySelectorAll('[data-bl-region-sub]')), blRegionAutoWrap: document.getElementById('blRegionAutoWrap'), blRegionAlignWrap: document.getElementById('blRegionAlignWrap'), blRegionHintText: document.getElementById('blRegionHintText'), selBlScope: document.getElementById('selBlScope'), numBlTargetY: document.getElementById('numBlTargetY'), btnBlPickY: document.getElementById('btnBlPickY'), btnBlAutoMean: document.getElementById('btnBlAutoMean'), btnBlSetZero: document.getElementById('btnBlSetZero'), blModelBtns: Array.from(document.querySelectorAll('[data-bl-model]')), rngBlStrength: document.getElementById('rngBlStrength'), lblBlStrength: document.getElementById('lblBlStrength'), blProtectBtns: Array.from(document.querySelectorAll('[data-bl-protect]')), blFeatherWrap: document.getElementById('blFeatherWrap'), rngBlFeather: document.getElementById('rngBlFeather'), lblBlFeather: document.getElementById('lblBlFeather'), rngBlRegionRipple: document.getElementById('rngBlRegionRipple'), lblBlRegionRipple: document.getElementById('lblBlRegionRipple'), rngBlRegionFeather: document.getElementById('rngBlRegionFeather'), lblBlRegionFeather: document.getElementById('lblBlRegionFeather'), selBlRegionDensify: document.getElementById('selBlRegionDensify'), btnBlClearZones: document.getElementById('btnBlClearZones'), blZoneList: document.getElementById('blZoneList'), btnApplyBaseline: document.getElementById('btnApplyBaseline'),
      panelStatOpts: document.getElementById('panelStatOpts'), txtPeakGroupName: document.getElementById('txtPeakGroupName'), chkStatAllVisible: document.getElementById('chkStatAllVisible'), chkShowPeakMarkers: document.getElementById('chkShowPeakMarkers'), btnClearAllStats: document.getElementById('btnClearAllStats'),
      panelStatSimOpts: document.getElementById('panelStatSimOpts'), btnSimSelectAll: document.getElementById('btnSimSelectAll'), btnSimSelectActive: document.getElementById('btnSimSelectActive'), simSourceList: document.getElementById('simSourceList'), numSimCount: document.getElementById('numSimCount'), numSimPeakRsd: document.getElementById('numSimPeakRsd'), numSimShiftX: document.getElementById('numSimShiftX'), numSimFwhmSpread: document.getElementById('numSimFwhmSpread'), numSimSkewSpread: document.getElementById('numSimSkewSpread'), numSimBaseNoise: document.getElementById('numSimBaseNoise'), selSimBaseUnit: document.getElementById('selSimBaseUnit'), numSimBaseWave: document.getElementById('numSimBaseWave'), numSimEpHalfWidth: document.getElementById('numSimEpHalfWidth'), btnSimAutoAllEps: document.getElementById('btnSimAutoAllEps'), simAutoTargetChips: document.getElementById('simAutoTargetChips'), btnSimClearZones: document.getElementById('btnSimClearZones'), simZoneList: document.getElementById('simZoneList'), chkSimZoneOnlyResim: document.getElementById('chkSimZoneOnlyResim'), btnRunSim: document.getElementById('btnRunSim'), btnResimSelected: document.getElementById('btnResimSelected'), btnClearSimSeries: document.getElementById('btnClearSimSeries'),

      panelCalcSigma: document.getElementById('panelCalcSigma'), selSigmaPickMode: document.getElementById('selSigmaPickMode'), txtSigmaUnit: document.getElementById('txtSigmaUnit'),
      sigmaMultiEpWrap: document.getElementById('sigmaMultiEpWrap'), sigmaTargetEpList: document.getElementById('sigmaTargetEpList'), btnSyncEpFromProject: document.getElementById('btnSyncEpFromProject'), btnAddSigmaTargetEp: document.getElementById('btnAddSigmaTargetEp'), btnExtractMultiSigma: document.getElementById('btnExtractMultiSigma'), btnSaveAllMultiSigma: document.getElementById('btnSaveAllMultiSigma'),
      sigmaLiveCard: document.getElementById('sigmaLiveCard'), btnSaveSigma: document.getElementById('btnSaveSigma'), btnClearSigmaPts: document.getElementById('btnClearSigmaPts'), chkBindLiveSigma: document.getElementById('chkBindLiveSigma'),
      savedSigmaList: document.getElementById('savedSigmaList'), btnExportSigmaJson: document.getElementById('btnExportSigmaJson'), btnImportSigmaJson: document.getElementById('btnImportSigmaJson'),

      panelCalcLod: document.getElementById('panelCalcLod'), btnTopLodLib: document.getElementById('btnTopLodLib'), btnAutoCalcProjectLod: document.getElementById('btnAutoCalcProjectLod'), btnOpenLodLibModal: document.getElementById('btnOpenLodLibModal'), btnImportLodFromErrBar: document.getElementById('btnImportLodFromErrBar'), btnImportFromStats: document.getElementById('btnImportFromStats'), btnPasteLodData: document.getElementById('btnPasteLodData'),
      autoLodModal: document.getElementById('autoLodModal'), btnCloseAutoLodModal: document.getElementById('btnCloseAutoLodModal'), autoLodKpiStrip: document.getElementById('autoLodKpiStrip'), chkAutoLodSelectAll: document.getElementById('chkAutoLodSelectAll'), chkAutoLodIncludeRef: document.getElementById('chkAutoLodIncludeRef'), selAutoLodFactor: document.getElementById('selAutoLodFactor'), btnRescanAutoLod: document.getElementById('btnRescanAutoLod'), btnAutoLodOpenLib: document.getElementById('btnAutoLodOpenLib'), autoLodTableWrap: document.getElementById('autoLodTableWrap'), autoLodSkippedBox: document.getElementById('autoLodSkippedBox'), autoLodSkippedList: document.getElementById('autoLodSkippedList'), btnAutoLodWriteBack: document.getElementById('btnAutoLodWriteBack'), btnAutoLodExportXlsx: document.getElementById('btnAutoLodExportXlsx'), btnAutoLodSaveToLib: document.getElementById('btnAutoLodSaveToLib'),
      lodLibModal: document.getElementById('lodLibModal'), btnCloseLodLibModal: document.getElementById('btnCloseLodLibModal'), btnLodLibViewList: document.getElementById('btnLodLibViewList'), btnLodLibViewMatrix: document.getElementById('btnLodLibViewMatrix'), selLodLibAnalyte: document.getElementById('selLodLibAnalyte'), selLodLibProject: document.getElementById('selLodLibProject'), inpLodLibSearch: document.getElementById('inpLodLibSearch'), btnLodLibResetFilter: document.getElementById('btnLodLibResetFilter'), selLodLibSort: document.getElementById('selLodLibSort'), lodLibStatsBadge: document.getElementById('lodLibStatsBadge'), selLodLibPreviewScope: document.getElementById('selLodLibPreviewScope'), lblLodLibPreviewTarget: document.getElementById('lblLodLibPreviewTarget'), rngLodLibPreviewMul: document.getElementById('rngLodLibPreviewMul'), numLodLibPreviewMul: document.getElementById('numLodLibPreviewMul'), btnLodLibResetMul: document.getElementById('btnLodLibResetMul'), selLodLibTargetGrade: document.getElementById('selLodLibTargetGrade'), btnLodLibAutoMul: document.getElementById('btnLodLibAutoMul'), lodLibReachSummary: document.getElementById('lodLibReachSummary'), selLodLibBlankScope: document.getElementById('selLodLibBlankScope'), btnLodLibApplyBlank: document.getElementById('btnLodLibApplyBlank'), btnLodLibBlankRuns: document.getElementById('btnLodLibBlankRuns'), lodLibPendingPlanBanner: document.getElementById('lodLibPendingPlanBanner'), lodLibBlankRunsDrawer: document.getElementById('lodLibBlankRunsDrawer'), lodLibFeedbackBar: document.getElementById('lodLibFeedbackBar'), lodLibTableWrap: document.getElementById('lodLibTableWrap'), btnLodLibDeleteSelected: document.getElementById('btnLodLibDeleteSelected'), btnLodLibExportJson: document.getElementById('btnLodLibExportJson'), btnLodLibImportJson: document.getElementById('btnLodLibImportJson'), lodLibJsonInput: document.getElementById('lodLibJsonInput'), btnLodLibCopyTable: document.getElementById('btnLodLibCopyTable'), btnLodLibExportXlsx: document.getElementById('btnLodLibExportXlsx'),
      selLodSigma: document.getElementById('selLodSigma'), numLodManualSigma: document.getElementById('numLodManualSigma'), selLodFactor: document.getElementById('selLodFactor'), txtConcUnit: document.getElementById('txtConcUnit'),
      lodLiveCard: document.getElementById('lodLiveCard'), btnSaveLod: document.getElementById('btnSaveLod'), btnCopyLodOriginCols: document.getElementById('btnCopyLodOriginCols'), btnCopyLodSummary: document.getElementById('btnCopyLodSummary'), lodSavedCountBadge: document.getElementById('lodSavedCountBadge'), savedLodList: document.getElementById('savedLodList'),
      panelCalcErrBar: document.getElementById('panelCalcErrBar'), btnErrImportByGroup: document.getElementById('btnErrImportByGroup'), btnErrAppendAsRow: document.getElementById('btnErrAppendAsRow'), btnPasteErrBarData: document.getElementById('btnPasteErrBarData'), selErrScale: document.getElementById('selErrScale'), txtErrYUnit: document.getElementById('txtErrYUnit'), errBarLiveCard: document.getElementById('errBarLiveCard'), btnSendErrBarToLod: document.getElementById('btnSendErrBarToLod'), btnCopyOriginErrCols: document.getElementById('btnCopyOriginErrCols'), btnClearErrBarRows: document.getElementById('btnClearErrBarRows'),
      ddAccount: document.getElementById('ddAccount'), btnAccountMenu: document.getElementById('btnAccountMenu'), miCloudLogin: document.getElementById('miCloudLogin'), miCloudSyncNow: document.getElementById('miCloudSyncNow'), miCloudPush: document.getElementById('miCloudPush'), miCloudPull: document.getElementById('miCloudPull'), sepCloudLogout: document.getElementById('sepCloudLogout'), miCloudLogout: document.getElementById('miCloudLogout'),
      cloudAuthModal: document.getElementById('cloudAuthModal'), cloudStatusBox: document.getElementById('cloudStatusBox'), txtGitHubToken: document.getElementById('txtGitHubToken'), cloudSyncSpinner: document.getElementById('cloudSyncSpinner'), btnCancelCloudAuth: document.getElementById('btnCancelCloudAuth'), btnCloudPullNow: document.getElementById('btnCloudPullNow'), btnConfirmCloudLogin: document.getElementById('btnConfirmCloudLogin'),

      chkShowOrig: document.getElementById('chkShowOrig'), chkShowPoints: document.getElementById('chkShowPoints'), chkHighlightMod: document.getElementById('chkHighlightMod'), chkZoomXOnly: document.getElementById('chkZoomXOnly'), btnCycleView: document.getElementById('btnCycleView'), compareFadeRow: document.getElementById('compareFadeRow'), rngCompareFade: document.getElementById('rngCompareFade'), lblCompareFade: document.getElementById('lblCompareFade'), btnToggleAnnotations: document.getElementById('btnToggleAnnotations'), btnResetView: document.getElementById('btnResetView'),
      dropZone: document.getElementById('dropZone'), dropOverlay: document.getElementById('dropOverlay'), canvas: document.getElementById('plotCanvas'), canvasCoordTooltip: document.getElementById('canvasCoordTooltip'), btnCanvasHelp: document.getElementById('btnCanvasHelp'), canvasSubHint: document.getElementById('canvasSubHint'),
      plotViewTabs: document.getElementById('plotViewTabs'), btnViewCurve: document.getElementById('btnViewCurve'), btnViewSplit: document.getElementById('btnViewSplit'), btnViewLod: document.getElementById('btnViewLod'), btnViewErrBar: document.getElementById('btnViewErrBar'),
      splitPlotResizer: document.getElementById('splitPlotResizer'), splitLodPane: document.getElementById('splitLodPane'), splitLodCanvas: document.getElementById('splitLodCanvas'), splitR2Badge: document.getElementById('splitR2Badge'), splitLodBadge: document.getElementById('splitLodBadge'), lodDragModeBtns: Array.from(document.querySelectorAll('[data-lod-drag-mode]')), btnSplitTogglePiecewise: document.getElementById('btnSplitTogglePiecewise'), splitLodRankBar: document.getElementById('splitLodRankBar'), splitRankSummary: document.getElementById('splitRankSummary'), splitRankGap: document.getElementById('splitRankGap'), splitRankTrack: document.getElementById('splitRankTrack'),
      lodBenchGradeBadge: document.getElementById('lodBenchGradeBadge'), selLodAnalyte: document.getElementById('selLodAnalyte'), lodBenchCard: document.getElementById('lodBenchCard'), btnOpenBenchModal: document.getElementById('btnOpenBenchModal'), btnCopyBenchTable: document.getElementById('btnCopyBenchTable'), selLodTargetGrade: document.getElementById('selLodTargetGrade'), rngSigmaPreview: document.getElementById('rngSigmaPreview'), lblSigmaPreview: document.getElementById('lblSigmaPreview'), lodWhatIfBox: document.getElementById('lodWhatIfBox'), selReverseSigmaScope: document.getElementById('selReverseSigmaScope'), btnApplySigmaToBlank: document.getElementById('btnApplySigmaToBlank'),
      benchModal: document.getElementById('benchModal'), btnCloseBenchModal: document.getElementById('btnCloseBenchModal'), selBenchModalAnalyte: document.getElementById('selBenchModalAnalyte'), benchModalCount: document.getElementById('benchModalCount'), btnBenchPasteBatch: document.getElementById('btnBenchPasteBatch'), btnBenchImportJson: document.getElementById('btnBenchImportJson'), btnBenchExportJson: document.getElementById('btnBenchExportJson'), btnBenchCopyPaper: document.getElementById('btnBenchCopyPaper'), inpBenchMaterial: document.getElementById('inpBenchMaterial'), inpBenchMethod: document.getElementById('inpBenchMethod'), inpBenchRange: document.getElementById('inpBenchRange'), inpBenchLod: document.getElementById('inpBenchLod'), selBenchUnit: document.getElementById('selBenchUnit'), inpBenchSource: document.getElementById('inpBenchSource'), btnAddBenchRow: document.getElementById('btnAddBenchRow'), benchTableWrap: document.getElementById('benchTableWrap'), benchJsonInput: document.getElementById('benchJsonInput'),
      lodFitModeBtns: Array.from(document.querySelectorAll('[data-lod-fit-mode]')), lodSplitConcWrap: document.getElementById('lodSplitConcWrap'), selLodSplitConc: document.getElementById('selLodSplitConc'),
      canvasNavTools: document.getElementById('canvasNavTools'), btnQuickPan: document.getElementById('btnQuickPan'), btnZoomIn: document.getElementById('btnZoomIn'), btnZoomOut: document.getElementById('btnZoomOut'), btnQuickResetView: document.getElementById('btnQuickResetView'),

      tabDataTable: document.getElementById('tabDataTable'), tabStatTable: document.getElementById('tabStatTable'), tabSigmaTable: document.getElementById('tabSigmaTable'), tabLodTable: document.getElementById('tabLodTable'), tabErrBarTable: document.getElementById('tabErrBarTable'),
      dataTableControls: document.getElementById('dataTableControls'), statTableControls: document.getElementById('statTableControls'), sigmaTableControls: document.getElementById('sigmaTableControls'), lodTableControls: document.getElementById('lodTableControls'), errBarTableControls: document.getElementById('errBarTableControls'),
      btnCopyStatTable: document.getElementById('btnCopyStatTable'), btnCopySigmaTable: document.getElementById('btnCopySigmaTable'), btnCopyLodTable: document.getElementById('btnCopyLodTable'), btnAddLodRow: document.getElementById('btnAddLodRow'),
      btnAddErrRow: document.getElementById('btnAddErrRow'), btnCopyErrOrigin: document.getElementById('btnCopyErrOrigin'), btnCopyErrFull: document.getElementById('btnCopyErrFull'),
      chkShowOrigCols: document.getElementById('chkShowOrigCols'), chkShowEditCols: document.getElementById('chkShowEditCols'), chkOnlyModified: document.getElementById('chkOnlyModified'),
      tableStats: document.getElementById('tableStats'), dataTableHead: document.getElementById('dataTableHead'), dataTableBody: document.getElementById('dataTableBody'),
      statusMsg: document.getElementById('statusMsg'), fileInfo: document.getElementById('fileInfo'),

      colCtxMenu: document.getElementById('colCtxMenu'), ctxCopyWithHeader: document.getElementById('ctxCopyWithHeader'), ctxCopyValuesOnly: document.getElementById('ctxCopyValuesOnly'),
      ctxEditSep: document.getElementById('ctxEditSep'), ctxPasteCol: document.getElementById('ctxPasteCol'), ctxCutResetCol: document.getElementById('ctxCutResetCol'),
      ctxSelectGroup: document.getElementById('ctxSelectGroup'), ctxSelectAllCols: document.getElementById('ctxSelectAllCols'), ctxClearSel: document.getElementById('ctxClearSel'),

      pasteModal: document.getElementById('pasteModal'), pasteModalTitle: document.getElementById('pasteModalTitle'), pasteModalHint: document.getElementById('pasteModalHint'),
      pasteTextarea: document.getElementById('pasteTextarea'), btnCancelPaste: document.getElementById('btnCancelPaste'), btnConfirmPaste: document.getElementById('btnConfirmPaste'),

      exportModal: document.getElementById('exportModal'), exportModalTitle: document.getElementById('exportModalTitle'),
      rowExpStats: document.getElementById('rowExpStats'), chkExpStats: document.getElementById('chkExpStats'), lblExpStats: document.getElementById('lblExpStats'),
      rowExpSigma: document.getElementById('rowExpSigma'), chkExpSigma: document.getElementById('chkExpSigma'), lblExpSigma: document.getElementById('lblExpSigma'),
      rowExpLod: document.getElementById('rowExpLod'), chkExpLod: document.getElementById('chkExpLod'), lblExpLod: document.getElementById('lblExpLod'),
      rowExpErrBar: document.getElementById('rowExpErrBar'), chkExpErrBar: document.getElementById('chkExpErrBar'), lblExpErrBar: document.getElementById('lblExpErrBar'),
      btnCancelExport: document.getElementById('btnCancelExport'), btnConfirmExport: document.getElementById('btnConfirmExport')
    };

    function setStatus(msg) { dom.statusMsg.textContent = msg; }
    function updatePeakShiftControls() {
      const sels = Array.isArray(AppState.peakSelections) ? AppState.peakSelections : [];
      const hasSel = sels.length > 0 && Boolean(getActiveSeries());
      dom.btnApplyPeakShift.disabled = !hasSel; dom.btnClearPeakSel.disabled = !hasSel;
      if (dom.peakShiftMultiBtns) {
        dom.peakShiftMultiBtns.forEach(b => b.classList.toggle('active', (b.dataset.peakShiftMulti === 'multi') === Boolean(AppState.peakShiftMulti)));
      }
      if (dom.peakShiftZoneWrap && dom.peakShiftZoneList) {
        dom.peakShiftZoneWrap.style.display = sels.length > 0 ? '' : 'none';
        if (dom.lblPeakShiftZoneCnt) dom.lblPeakShiftZoneCnt.textContent = `已选峰区 (${sels.length})`;
        dom.peakShiftZoneList.innerHTML = sels.map((ps, idx) =>
          `<div style="display:flex;align-items:center;justify-content:space-between;background:#f5f3ff;border:1px solid #ddd6fe;border-radius:4px;padding:2px 6px;font-size:11px;color:#5b21b6;">
            <span><strong>峰${idx + 1}</strong>: [${formatTick(ps.xStart)} ~ ${formatTick(ps.xEnd)}]</span>
            <button class="btn btn-xs" data-del-peak-sel="${idx}" style="padding:0 5px;line-height:1.4;border:none;background:transparent;color:#7c3aed;cursor:pointer;" title="移除此峰区">×</button>
          </div>`
        ).join('');
      }
    }
    function updatePeakTiltControls() {
      const s = getActiveSeries(), ts = AppState.peakTiltSelection;
      const hasSel = Boolean(ts && s && (AppState.peakTiltScope === 'visible' || ts.seriesId === s.id));
      dom.rngPeakTiltPos.disabled = !hasSel;
      dom.btnPeakTiltCenter.disabled = !hasSel;
      dom.btnClearPeakTiltSel.disabled = !hasSel;
      if (hasSel) {
        dom.rngPeakTiltPos.value = '0';
        dom.lblPeakTiltPos.textContent = '0%';
      }
    }
    function updatePeakSymControls() {
      const s = getActiveSeries(), ss = AppState.peakSymSelection;
      const hasSel = Boolean(ss && s && (AppState.peakSymScope === 'visible' || ss.seriesId === s.id));
      dom.rngPeakSymFwhm.disabled = !hasSel;
      dom.rngPeakSymSkew.disabled = !hasSel;
      if (dom.rngPeakSymRipple) dom.rngPeakSymRipple.disabled = !hasSel;
      if (dom.btnPeakSymReseed) dom.btnPeakSymReseed.disabled = !hasSel;
      dom.btnPeakSymReset.disabled = !hasSel;
      dom.btnClearPeakSymSel.disabled = !hasSel;
      dom.rngPeakSymFwhm.value = String(AppState.peakSymFwhm);
      dom.lblPeakSymFwhm.textContent = `${AppState.peakSymFwhm}%`;
      dom.rngPeakSymSkew.value = String(AppState.peakSymSkew);
      dom.lblPeakSymSkew.textContent = `${AppState.peakSymSkew > 0 ? '+' : ''}${AppState.peakSymSkew}%`;
      if (dom.rngPeakSymRipple) dom.rngPeakSymRipple.value = String(AppState.peakSymRipple);
      if (dom.lblPeakSymRipple) dom.lblPeakSymRipple.textContent = `${AppState.peakSymRipple}%`;
    }
    function updateBrushControls() {
      const bm = AppState.brushMode || 'scale';
      if (dom.brushModeBtns) dom.brushModeBtns.forEach(b => b.classList.toggle('active', b.dataset.brushMode === bm));
      if (dom.brushScaleWrap) dom.brushScaleWrap.style.display = bm === 'scale' ? '' : 'none';
      if (dom.brushFitWrap) dom.brushFitWrap.style.display = bm === 'fit' ? '' : 'none';
      if (dom.brushFreeWrap) dom.brushFreeWrap.style.display = bm === 'free' ? '' : 'none';
      const s = getActiveSeries(), bs = AppState.brushScaleSelection;
      const hasSel = Boolean(bs && s && (AppState.brushScaleScope === 'visible' || getSelectedSeriesIndices('active').length > 1 || bs.seriesId === s.id));
      if (dom.rngBrushScalePct) {
        dom.rngBrushScalePct.disabled = !hasSel;
        if (!hasSel) { dom.rngBrushScalePct.value = '100'; dom.lblBrushScalePct.textContent = '100%'; }
      }
      if (dom.btnApplyBrushTargetY) dom.btnApplyBrushTargetY.disabled = !hasSel;
      if (dom.btnClearBrushSel) dom.btnClearBrushSel.disabled = !hasSel;
      if (hasSel && dom.numBrushTargetPeakY && s) {
        const rng = findIndexRangeByX(s.curX, bs.xStart, bs.xEnd);
        if (rng.idxStart >= 0 && rng.idxEnd > rng.idxStart + 1) {
          let bestIdx = rng.idxStart, bestAbs = -1;
          for (let k = rng.idxStart; k <= rng.idxEnd; k++) {
            const dev = Math.abs(s.curY[k] - computeSlopeBaselineAt(s.curX, s.curY, rng.idxStart, rng.idxEnd, k));
            if (!Number.isNaN(dev) && dev > bestAbs) { bestAbs = dev; bestIdx = k; }
          }
          dom.numBrushTargetPeakY.value = Number(s.curY[bestIdx].toPrecision(6));
        }
      } else if (!hasSel && dom.numBrushTargetPeakY) {
        dom.numBrushTargetPeakY.value = '';
      }
      // 刷新「区间贴合」参考曲线下拉与按钮可用性
      if (dom.selBrushFitRef) {
        const others = AppState.series.filter(ser => !s || ser.id !== s.id);
        const curVal = AppState.brushFitRefId || dom.selBrushFitRef.value;
        dom.selBrushFitRef.innerHTML = others.length > 0
          ? others.map(ser => `<option value="${ser.id}">${escapeHtml(ser.name)}</option>`).join('')
          : '<option value="">（无其他参考曲线）</option>';
        if (others.some(ser => ser.id === curVal)) {
          dom.selBrushFitRef.value = curVal;
          AppState.brushFitRefId = curVal;
        } else if (others.length > 0) {
          dom.selBrushFitRef.value = others[0].id;
          AppState.brushFitRefId = others[0].id;
        } else {
          AppState.brushFitRefId = '';
        }
      }
      const bf = AppState.brushFitSelection;
      const hasFitSel = Boolean(bf && s && bf.seriesId === s.id);
      const hasRef = Boolean(AppState.brushFitRefId && AppState.series.some(ser => ser.id === AppState.brushFitRefId));
      if (dom.rngBrushFitStrength) dom.rngBrushFitStrength.disabled = !(hasFitSel && hasRef);
      if (dom.btnApplyBrushFit100) dom.btnApplyBrushFit100.disabled = !(hasFitSel && hasRef);
      if (dom.btnClearBrushFitSel) dom.btnClearBrushFitSel.disabled = !hasFitSel;
    }
    function updateMoveControls() {
      const isAlign = AppState.blMode === 'region' && AppState.blRegionSub === 'align';
      const hasSel = Boolean(isAlign && AppState.moveSelection && getActiveSeries() && AppState.moveSelection.seriesId === getActiveSeries().id);
      const hasTargetY = !Number.isNaN(AppState.moveTargetY);
      dom.btnApplyCompress.disabled = !hasSel;
      dom.btnAlignBaseY.disabled = !(hasSel && hasTargetY);
      dom.btnClearMoveSel.disabled = !hasSel;
    }
    let _coordHoverTimer = null;
    let _coordHoverAnchor = null;
    function escapeHtml(str) {
      return String(str == null ? '' : str)
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#39;');
    }
    function hideCoordTooltip() {
      if (_coordHoverTimer) { clearTimeout(_coordHoverTimer); _coordHoverTimer = null; }
      _coordHoverAnchor = null;
      if (dom.canvasCoordTooltip) dom.canvasCoordTooltip.style.display = 'none';
    }
    function buildCoordTooltipHtml() {
      if (AppState.plotView === 'lod') {
        const hp = AppState.lodScatterHitPoints.find(p => p.uid === AppState.lodHoverUid);
        if (!hp || !hp.row) return '';
        const st = hp.row.enabled ? '参与拟合' : '已剔除';
        const sdLine = (Number.isFinite(hp.row.sd) && hp.row.sd > 0)
          ? `<div class="tt-sub">误差棒: ±${escapeHtml(formatScientificNice(hp.row.sd))}${Math.abs(hp.row.yVal) > 1e-18 ? ` (RSD ${(hp.row.sd / Math.abs(hp.row.yVal) * 100).toFixed(2)}%)` : ''}</div>`
          : '';
        return `<div class="tt-title">LOD 散点 (${st})</div><div>浓度 C: ${escapeHtml(String(hp.row.conc))}</div><div>响应 Y: ${escapeHtml(formatScientificNice(hp.row.yVal))}</div>${sdLine}`;
      }
      if (!isCurveCanvasActive() || !AppState.mouseData) return '';
      const md = AppState.mouseData;
      const s = AppState.series[AppState.hoverSeriesIdx >= 0 ? AppState.hoverSeriesIdx : AppState.activeSeriesIdx];
      let html = `<div class="tt-title">${escapeHtml(s ? s.name : '-')}</div>`;
      html += `<div>光标: (${escapeHtml(formatTick(md.x))}, ${escapeHtml(formatTick(md.y))})</div>`;
      if (AppState.hoverIndex >= 0 && s) {
        html += `<div class="tt-sub">#${AppState.hoverIndex + 1}: (${escapeHtml(getFormattedSeriesVal(s, AppState.hoverIndex, 'x'))}, ${escapeHtml(getFormattedSeriesVal(s, AppState.hoverIndex, 'y'))})</div>`;
      }
      return html;
    }
    function showCoordTooltipAt(pos) {
      const el = dom.canvasCoordTooltip;
      if (!el || !dom.canvasWrap) return;
      const html = buildCoordTooltipHtml();
      if (!html) { el.style.display = 'none'; return; }
      el.innerHTML = html;
      el.style.display = 'block';
      const wrapW = dom.canvasWrap.clientWidth || 400;
      const wrapH = dom.canvasWrap.clientHeight || 300;
      const tipW = el.offsetWidth || 160;
      const tipH = el.offsetHeight || 50;
      let left = pos.x + 14;
      let top = pos.y + 14;
      if (left + tipW + 8 > wrapW) left = Math.max(8, pos.x - tipW - 14);
      if (top + tipH + 8 > wrapH) top = Math.max(8, pos.y - tipH - 14);
      el.style.left = `${Math.round(left)}px`;
      el.style.top = `${Math.round(top)}px`;
    }
    function scheduleCoordTooltip(pos) {
      if (!pos) { hideCoordTooltip(); return; }
      if (_coordHoverAnchor) {
        const dx = pos.x - _coordHoverAnchor.x, dy = pos.y - _coordHoverAnchor.y;
        if (dx * dx + dy * dy <= 9) return; // 3px 内微抖不重置 1s 计时
      }
      hideCoordTooltip();
      _coordHoverAnchor = { x: pos.x, y: pos.y };
      _coordHoverTimer = setTimeout(() => {
        _coordHoverTimer = null;
        if (!_coordHoverAnchor || AppState.dragState) return;
        showCoordTooltipAt(_coordHoverAnchor);
      }, 1000);
    }
    function updateCoordReadout() {
      // 上方常驻光标栏已取消，改为鼠标停留 >1s 后在鼠标旁浮层显示
      if (dom.canvasCoordTooltip && dom.canvasCoordTooltip.style.display === 'block' && _coordHoverAnchor) {
        showCoordTooltipAt(_coordHoverAnchor);
      }
    }
    function populateManualColumnSelectors() {
      dom.selXCol.innerHTML = '<option value="-1">[行号索引 0..N]</option>'; dom.selYCol.innerHTML = '';
      AppState.colNames.forEach((name, i) => {
        dom.selXCol.insertAdjacentHTML('beforeend', `<option value="${i}">${i + 1}: ${name}</option>`);
        dom.selYCol.insertAdjacentHTML('beforeend', `<option value="${i}">${i + 1}: ${name}</option>`);
      });
      dom.selXCol.value = String(AppState.manualXCol); dom.selYCol.value = String(AppState.manualYCol);
    }

    function renderSeriesList() {
      const selSet = new Set(getSelectedSeriesIndices('active'));
      dom.seriesCountBadge.textContent = selSet.size > 1 ? `已选 ${selSet.size}/${AppState.series.length} 条` : `${AppState.series.length} 条`;
      dom.seriesList.innerHTML = '';
      AppState.series.forEach((s, idx) => {
        const isAct = selSet.has(idx), modCnt = countSeriesModified(s), addedPts = s.curX.length - s.origX.length;
        const badgeText = addedPts > 0 ? `改${modCnt}/+${addedPts}点` : `改${modCnt}`;
        const div = document.createElement('div'); div.className = 'series-item' + (isAct ? ' active' : '');
        const resimBtnHtml = s.isSimulated ? `<button class="btn btn-xs" data-resim-one="${idx}" title="原地重算此条平行曲线并自动更新关联表" style="padding:1px 5px;font-size:10px;">重算</button>` : '';
        const renameBtnHtml = s.isSimulated ? `<button class="btn btn-xs" data-rename-one="${idx}" title="改名并转为独立真实测试曲线（数据表切为 原X/原Y，可再执行平行仿真）" style="padding:1px 5px;font-size:10px;">改名</button>` : '';
        div.innerHTML = `<input type="checkbox" ${s.visible ? 'checked' : ''} title="显隐" /><span class="series-swatch" style="background:${s.color};"></span><span class="series-name" title="${escapeHtml(s.name)}（单击单选，双击改名${s.isSimulated ? '/转正为真实曲线' : ''}，Ctrl多选，Shift连选）">${escapeHtml(s.name)}</span>${modCnt > 0 ? `<span class="series-badge">${badgeText}</span>` : ''}${renameBtnHtml}${resimBtnHtml}`;
        div.querySelector('input').addEventListener('click', e => { e.stopPropagation(); s.visible = e.target.checked; renderPlot(); });
        const rb = div.querySelector('[data-resim-one]');
        if (rb) rb.addEventListener('click', e => { e.stopPropagation(); if (window.resimulateSingleSeries) window.resimulateSingleSeries(idx); });
        const rnb = div.querySelector('[data-rename-one]');
        if (rnb) rnb.addEventListener('click', e => { e.stopPropagation(); startInlineRenameSeries(idx, div); });
        const nameEl = div.querySelector('.series-name');
        if (nameEl) nameEl.addEventListener('dblclick', e => { e.stopPropagation(); startInlineRenameSeries(idx, div); });
        div.addEventListener('click', e => { if (e.target.closest('.ds-tab-edit')) return; handleSeriesSelectClick(idx, e); });
        div.addEventListener('contextmenu', e => {
          e.preventDefault(); e.stopPropagation(); closeAllPopups();
          if (!AppState.selectedSeriesIds.has(s.id)) {
            AppState.activeSeriesIdx = idx;
            AppState.selectedSeriesIds.clear();
            AppState.selectedSeriesIds.add(s.id);
            AppState.lastSeriesAnchorIdx = idx;
            renderSeriesList(); renderPlot();
          }
          AppState.ctxTargetSeriesIdx = idx;
          updatePasteSeriesBtn();
          if (dom.seriesCtxMenu) {
            dom.seriesCtxMenu.classList.add('open');
            dom.seriesCtxMenu.style.left = `${Math.min(e.clientX, window.innerWidth - dom.seriesCtxMenu.offsetWidth - 6)}px`;
            dom.seriesCtxMenu.style.top = `${Math.min(e.clientY, window.innerHeight - dom.seriesCtxMenu.offsetHeight - 6)}px`;
          }
        });
        dom.seriesList.appendChild(div);
      });
      if (dom.btnCopySeries) dom.btnCopySeries.disabled = AppState.series.length === 0;
      if (dom.btnDeleteSeries) dom.btnDeleteSeries.disabled = AppState.series.length === 0;
      updatePasteSeriesBtn();
      renderArchivedSeriesList();
    }

    function renameSeriesItem(idx, newName) {
      const s = AppState.series[idx];
      const clean = String(newName || '').trim();
      if (!s || !clean || clean === s.name) return false;
      const wasSim = Boolean(s.isSimulated);
      const stillSimPattern = /\[(?:平行|模拟|仿真)_\d+\]/.test(clean);
      const promoted = wasSim && !stillSimPattern;
      s.name = clean;
      if (promoted) {
        s.isSimulated = false;
        s.simBaseId = '';
        s.xCol = -1;
        s.yCol = -1;
        s.origX = Float64Array.from(s.curX);
        s.origY = Float64Array.from(s.curY);
      }
      for (const p of (AppState.sigmaPoints || [])) {
        if (p.seriesIdx === idx) p.seriesName = clean;
      }
      if (window.renderSimSourceList) window.renderSimSourceList();
      refreshAll();
      setStatus(promoted
        ? `已将平行曲线改名为「${clean}」并转为独立真实曲线（数据表已切为 原X/原Y 结构，可对其再次执行误差仿真）。`
        : `已将曲线重命名为「${clean}」（数据表与图例已同步更新）。`);
      return true;
    }

    function startInlineRenameSeries(idx, rowEl) {
      const s = AppState.series[idx];
      if (!s || !rowEl) return;
      const nameSpan = rowEl.querySelector('.series-name');
      if (!nameSpan) return;
      const inp = document.createElement('input');
      inp.type = 'text';
      inp.className = 'ds-tab-edit';
      inp.style.cssText = 'flex:1;min-width:60px;width:auto;';
      inp.value = s.isSimulated ? s.name.replace(/\[(?:平行|模拟|仿真)_\d+\]$/, '').trim() || s.name : s.name;
      nameSpan.replaceWith(inp);
      inp.focus();
      inp.select();
      let done = false;
      const finish = (save) => {
        if (done) return;
        done = true;
        const val = inp.value.trim();
        if (save && val && val !== s.name) renameSeriesItem(idx, val);
        else renderSeriesList();
      };
      inp.addEventListener('click', e => e.stopPropagation());
      inp.addEventListener('mousedown', e => e.stopPropagation());
      inp.addEventListener('keydown', e => {
        if (e.key === 'Enter' && !e.isComposing) { e.preventDefault(); e.stopPropagation(); finish(true); }
        else if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); finish(false); }
      });
      inp.addEventListener('blur', () => finish(true));
    }

    function renderArchivedSeriesList() {
      if (!dom.archivedSeriesWrap || !dom.archivedSeriesList) return;
      const list = Array.isArray(AppState.archivedSeries) ? AppState.archivedSeries : [];
      dom.archivedSeriesWrap.style.display = list.length > 0 ? '' : 'none';
      if (dom.archivedSeriesTitle) dom.archivedSeriesTitle.textContent = `已折叠曲线 (${list.length} 条)`;
      dom.archivedSeriesList.innerHTML = '';
      list.forEach((s, idx) => {
        const row = document.createElement('div');
        row.style.cssText = 'display:flex;align-items:center;justify-content:space-between;gap:4px;padding:2px 6px;background:#f8fafc;border:1px solid var(--border);border-radius:4px;font-size:11px;color:#475569;';
        row.innerHTML = `<span style="display:flex;align-items:center;gap:4px;min-width:0;overflow:hidden;"><span class="series-swatch" style="background:${s.color};flex-shrink:0;"></span><span style="overflow:hidden;text-overflow:ellipsis;white-space:nowrap;" title="${escapeHtml(s.name)}">${escapeHtml(s.name)}</span></span><button type="button" class="btn btn-xs" data-restore-arch="${idx}" style="padding:1px 6px;font-size:10.5px;flex-shrink:0;">恢复</button>`;
        row.querySelector('[data-restore-arch]').addEventListener('click', () => {
          const [restored] = AppState.archivedSeries.splice(idx, 1);
          if (restored) {
            restored.visible = true;
            AppState.series.push(restored);
            setStatus(`已恢复曲线「${restored.name}」。`);
            refreshAll();
          }
        });
        dom.archivedSeriesList.appendChild(row);
      });
    }

    function renderMergePanel() {
      if (!dom.mergeSegList) return;
      const { ordered, seams } = evaluateMergeSeams(AppState.mergeSegments);
      if (dom.btnConfirmMerge) dom.btnConfirmMerge.disabled = ordered.length < 2;
      if (ordered.length === 0) {
        dom.mergeSegList.innerHTML = '<div style="font-size:11px;color:#94a3b8;text-align:center;padding:6px;border:1px dashed var(--border);border-radius:5px;">在图上横向框选第 1 段有效区间（切子项目不清空）</div>';
      } else {
        dom.mergeSegList.innerHTML = '';
        ordered.forEach((item, idx) => {
          const seg = item.seg;
          const isAct = seg.uid === AppState.mergeActiveUid;
          const prevSeam = idx > 0 ? seams[idx - 1] : null;
          let seamHtml = '';
          if (prevSeam) {
            if (prevSeam.status === 'ok') {
              seamHtml = '<span style="font-size:10px;color:#15803d;background:#dcfce7;padding:0 4px;border-radius:3px;">✓ 已衔接</span>';
            } else {
              const txt = prevSeam.status === 'overlap' ? `重叠${formatTick(Math.abs(prevSeam.gap))}` : `断层${formatTick(prevSeam.gap)}`;
              seamHtml = `<span style="font-size:10px;color:#b91c1c;background:#fee2e2;padding:0 4px;border-radius:3px;">${txt}</span><button type="button" class="btn btn-xs" data-snap-merge="${seg.uid}" style="padding:0 4px;font-size:10px;color:#1d4ed8;" title="将本段左起点贴齐前段右端点">贴齐</button>`;
            }
          }
          const card = document.createElement('div');
          card.style.cssText = `display:flex;flex-direction:column;gap:2px;padding:4px 6px;border-radius:5px;cursor:pointer;font-size:11px;border:1px solid ${isAct ? '#2563eb' : 'var(--border)'};background:${isAct ? '#eff6ff' : '#fff'};`;
          card.innerHTML = `<div style="display:flex;align-items:center;justify-content:space-between;gap:4px;">
            <span style="display:flex;align-items:center;gap:4px;font-weight:600;color:#1e293b;min-width:0;overflow:hidden;"><span class="series-swatch" style="background:${seg.color};flex-shrink:0;"></span><span style="overflow:hidden;text-overflow:ellipsis;white-space:nowrap;" title="${escapeHtml(seg.datasetName)} / ${escapeHtml(seg.seriesName)}">段${idx + 1} · ${escapeHtml(seg.seriesName)}</span></span>
            <button type="button" class="btn btn-xs" data-del-merge="${seg.uid}" style="padding:0 4px;border:none;background:transparent;color:#94a3b8;cursor:pointer;" title="移除该段">×</button>
          </div>
          <div style="display:flex;align-items:center;justify-content:space-between;gap:4px;font-size:10.5px;color:#64748b;">
            <span>[${formatTick(item.xMin)} ~ ${formatTick(item.xMax)}]</span>
            <span style="display:flex;align-items:center;gap:3px;">${seamHtml}</span>
          </div>`;
          card.addEventListener('click', e => {
            if (e.target.closest('[data-del-merge]') || e.target.closest('[data-snap-merge]')) return;
            AppState.mergeActiveUid = seg.uid;
            renderMergePanel(); renderPlot();
          });
          card.querySelector('[data-del-merge]').addEventListener('click', e => {
            e.stopPropagation();
            AppState.mergeSegments = AppState.mergeSegments.filter(g => g.uid !== seg.uid);
            if (AppState.mergeActiveUid === seg.uid) AppState.mergeActiveUid = AppState.mergeSegments[0]?.uid ?? null;
            renderMergePanel(); renderPlot();
          });
          const snapBtn = card.querySelector('[data-snap-merge]');
          if (snapBtn && prevSeam) {
            snapBtn.addEventListener('click', e => {
              e.stopPropagation();
              if (prevSeam.status === 'overlap') {
                const targetX = prevSeam.xAEnd - (seg.dx || 0);
                const keepX = [], keepY = [];
                for (let i = 0; i < seg.origX.length; i++) {
                  if (seg.origX[i] >= targetX - 1e-12) { keepX.push(seg.origX[i]); keepY.push(seg.origY[i]); }
                }
                if (keepX.length >= 2) {
                  seg.origX = Float64Array.from(keepX);
                  seg.origY = Float64Array.from(keepY);
                  seg.xStart = Math.min(seg.origX[0], seg.origX[seg.origX.length - 1]);
                  seg.xEnd = Math.max(seg.origX[0], seg.origX[seg.origX.length - 1]);
                  setStatus(`已将「段${idx + 1}」左端重叠部分裁齐至前段衔接点 X=${formatTick(prevSeam.xAEnd)}。`);
                }
              } else {
                seg.dx = (seg.dx || 0) - prevSeam.gap;
                setStatus(`已将「段${idx + 1}」横向平移贴齐至 X=${formatTick(prevSeam.xAEnd)}（虚线为原曲线对照）。`);
              }
              renderMergePanel(); renderPlot();
            });
          }
          dom.mergeSegList.appendChild(card);
        });
      }
      const actSeg = AppState.mergeSegments.find(g => g.uid === AppState.mergeActiveUid);
      if (dom.mergeEditSegWrap) dom.mergeEditSegWrap.style.display = actSeg ? '' : 'none';
      if (actSeg) {
        const actOrder = ordered.findIndex(o => o.seg.uid === actSeg.uid);
        if (dom.lblMergeActiveSeg) dom.lblMergeActiveSeg.textContent = `② 段${actOrder + 1}（${actSeg.seriesName}）调位`;
        if (dom.mergeYModeBtns) dom.mergeYModeBtns.forEach(b => b.classList.toggle('active', b.dataset.mergeYmode === actSeg.yMode));
        if (dom.numMergeSegDy) dom.numMergeSegDy.value = Number((actSeg.dy || 0).toPrecision(5));
        if (dom.numMergeSegDx) dom.numMergeSegDx.value = Number((actSeg.dx || 0).toPrecision(5));
      }
      if (dom.chkMergeAllowX) dom.chkMergeAllowX.checked = Boolean(AppState.mergeAllowX);
      if (dom.mergeSegDxRow) dom.mergeSegDxRow.style.display = AppState.mergeAllowX ? '' : 'none';
      if (dom.mergeSmoothBtns) dom.mergeSmoothBtns.forEach(b => b.classList.toggle('active', b.dataset.mergeSmooth === AppState.mergeSmoothMode));
      if (dom.mergeBlendWrap) dom.mergeBlendWrap.style.display = AppState.mergeSmoothMode === 'feather' ? '' : 'none';
      if (dom.lblMergeBlendW) dom.lblMergeBlendW.textContent = Number(AppState.mergeBlendWidth).toFixed(3);
      if (dom.chkMergeIsolate) dom.chkMergeIsolate.checked = Boolean(AppState.mergeIsolateView);
      if (dom.selMergeOtherAct) dom.selMergeOtherAct.value = AppState.mergeOtherAction || 'keep';
      if (dom.selMergeTargetDs) {
        const curSel = AppState.mergeTargetDsId && AppState.datasets.some(d => d.id === AppState.mergeTargetDsId)
          ? AppState.mergeTargetDsId : AppState.activeDatasetId;
        dom.selMergeTargetDs.innerHTML = AppState.datasets.map(d =>
          `<option value="${d.id}">${escapeHtml(d.name)}${d.id === AppState.activeDatasetId ? '（当前）' : ''}</option>`
        ).join('');
        dom.selMergeTargetDs.value = curSel;
      }
    }

    function renderSigmaPanelAndLibrary() {
      const stats = computeSampleStats(AppState.sigmaPoints.map(p => p.yVal));
      dom.btnSaveSigma.disabled = !stats || stats.n < 2;
      if (!stats) {
        dom.sigmaLiveCard.innerHTML = `<div>样本数 N: <strong>0</strong></div><div>均值 ȳ: --</div><div>标准偏差 σ: <span class="big-val">--</span></div>`;
      } else {
        dom.sigmaLiveCard.innerHTML = `<div>样本数 N: <strong>${stats.n}</strong>${stats.n < 10 ? ' <span style="color:#d97706;">(建议≥10次)</span>' : ''}</div><div>均值 ȳ: ${formatScientificNice(stats.mean)} ${AppState.sigmaUnit}</div><div>标准偏差 σ: <span class="big-val">${formatScientificNice(stats.sigma)}</span> ${AppState.sigmaUnit}</div><div>RSD: ${stats.rsd.toFixed(2)}%</div>`;
      }

      if (dom.chkBindLiveSigma) dom.chkBindLiveSigma.checked = (AppState.liveSigmaDatasetId === AppState.activeDatasetId && AppState.activeDatasetId !== '');
      if (AppState.liveSigmaDatasetId === AppState.activeDatasetId) syncLiveSigmaFromBoundDataset();

      // 渲染已保存 σ 库 + 更新 LOD 下拉框
      const lblSigTitle = document.getElementById('lblSavedSigmaTitle');
      if (lblSigTitle) lblSigTitle.textContent = `已保存 σ 库 (${AppState.savedSigmas.length})`;
      dom.savedSigmaList.innerHTML = '';
      dom.selLodSigma.innerHTML = '<option value="">-- 请选择已保存的 σ --</option>';
      if (AppState.savedSigmas.length === 0) {
        dom.savedSigmaList.innerHTML = '<div style="font-size:11.5px;color:#64748b;padding:6px;text-align:center;">暂无已保存 σ</div>';
      } else {
        AppState.savedSigmas.forEach(sv => {
          const item = document.createElement('div');
          item.className = 'series-item' + (sv.id === AppState.lodSelectedSigmaId ? ' sigma-active' : '');
          item.innerHTML = `<span class="series-name" title="${sv.name} (${formatScientificNice(sv.sigma)} ${sv.unit}, N=${sv.n})">${sv.name}<div style="font-size:10.5px;color:#64748b;">σ=${formatScientificNice(sv.sigma)} ${sv.unit} (N=${sv.n})</div></span><button class="btn btn-xs btn-danger" data-del-sigma="${sv.id}" title="删除">删</button>`;
          item.addEventListener('click', e => {
            if (e.target.closest('[data-del-sigma]')) return;
            AppState.lodSelectedSigmaId = sv.id;
            AppState.lodManualSigma = sv.sigma;
            dom.selLodSigma.value = sv.id;
            dom.numLodManualSigma.value = sv.sigma;
            recomputeLodFit();
            renderSigmaPanelAndLibrary();
            setStatus(`已选用 σ「${sv.name}」= ${formatScientificNice(sv.sigma)} ${sv.unit}。`);
          });
          item.querySelector('[data-del-sigma]').addEventListener('click', () => {
            AppState.savedSigmas = AppState.savedSigmas.filter(x => x.id !== sv.id);
            persistSavedSigmas(true);
            if (AppState.lodSelectedSigmaId === sv.id) AppState.lodSelectedSigmaId = '';
            renderSigmaPanelAndLibrary();
            if (AppState.rightTab === 'sigma') renderDataTable();
            setStatus(`已删除 σ「${sv.name}」并同步更新云端。`);
          });
          dom.savedSigmaList.appendChild(item);

          const opt = document.createElement('option');
          opt.value = sv.id;
          opt.textContent = `${sv.name} (${formatScientificNice(sv.sigma)} ${sv.unit})`;
          dom.selLodSigma.appendChild(opt);
        });
        dom.selLodSigma.value = AppState.lodSelectedSigmaId;
      }
    }

    function renderLodLiveCard() {
      const fit = AppState.lodFitResult;
      if (!fit) {
        dom.lodLiveCard.innerHTML = `<div>拟合方程: --（至少需 2 个有效 C, Y 点）</div><div>斜率 S: -- | R²: --</div><div>LOD: <span class="big-val">--</span></div>`;
        return;
      }
      if (fit.piecewise && fit.seg1 && fit.seg2) {
        const s1 = fit.seg1.intercept >= 0 ? '+' : '-';
        const s2 = fit.seg2.intercept >= 0 ? '+' : '-';
        dom.lodLiveCard.innerHTML = `
          <div style="color:#be123c;">低段(${fit.seg1.cMin}~${fit.seg1.cMax}): Y=${formatScientificNice(fit.seg1.slope)}·C ${s1} ${formatScientificNice(Math.abs(fit.seg1.intercept))}</div>
          <div>低段 S₁: <strong>${formatScientificNice(Math.abs(fit.seg1.slope))}</strong> | R₁²: <strong>${fit.seg1.r2.toFixed(5)}</strong></div>
          <div style="color:#0369a1;margin-top:3px;">高段(${fit.seg2.cMin}~${fit.seg2.cMax}): Y=${formatScientificNice(fit.seg2.slope)}·C ${s2} ${formatScientificNice(Math.abs(fit.seg2.intercept))}</div>
          <div>高段 S₂: <strong>${formatScientificNice(Math.abs(fit.seg2.slope))}</strong> | R₂²: <strong>${fit.seg2.r2.toFixed(5)}</strong></div>
          <div style="margin-top:3px;">LOD(低段 ${AppState.lodFactor}σ/S₁): <span class="big-val">${Number.isFinite(fit.lod) ? formatScientificNice(fit.lod) + ' ' + AppState.lodConcUnit : '待选 σ'}</span></div>
        `;
        return;
      }
      const sign = fit.intercept >= 0 ? '+' : '-';
      const r2Color = fit.r2 >= 0.995 ? '#15803d' : (fit.r2 >= 0.99 ? '#c2410c' : '#dc2626');
      dom.lodLiveCard.innerHTML = `
        <div>Y = ${formatScientificNice(fit.slope)}·C ${sign} ${formatScientificNice(Math.abs(fit.intercept))}</div>
        <div>斜率 S: <strong>${formatScientificNice(Math.abs(fit.slope))}</strong> | R²: <strong style="color:${r2Color};">${fit.r2.toFixed(5)}</strong></div>
        <div>LOD (${AppState.lodFactor}σ/S): <span class="big-val">${Number.isFinite(fit.lod) ? formatScientificNice(fit.lod) + ' ' + AppState.lodConcUnit : '待选 σ'}</span></div>
        <div>LOQ (10σ/S): ${Number.isFinite(fit.loq) ? formatScientificNice(fit.loq) + ' ' + AppState.lodConcUnit : '--'}</div>
      `;
    }

    function renderErrBarLiveCard() {
      if (!dom.errBarLiveCard) return;
      const validRows = AppState.errBarRows.map(r => computeErrBarRowStats(r.values, AppState.errBarScale)).filter(st => st.n >= 1);
      const rsds = validRows.filter(st => st.n >= 2).map(st => st.rsd);
      const avgRsd = rsds.length > 0 ? (rsds.reduce((a, b) => a + b, 0) / rsds.length).toFixed(2) + '%' : '--';
      dom.errBarLiveCard.innerHTML = `
        <div>条件组数: <strong>${AppState.errBarRows.length}</strong> (有效 ${validRows.length})</div>
        <div>样本标准偏差: <code>STDEV.S (n-1)</code> · 单位: <strong>${AppState.errBarYUnit}</strong></div>
        <div>平均 RSD: <span class="big-val">${avgRsd}</span></div>
      `;
    }

    function renderErrBarTable() {
      const thead = dom.dataTableHead, tbody = dom.dataTableBody; thead.innerHTML = ''; tbody.innerHTML = '';
      dom.tableStats.textContent = `${AppState.errBarRows.length} 组`;
      const m = buildErrBarMatrix();
      const hdr = m.headerMatrix[0];
      AppState.tableCols = hdr.map((label, ci) => ({ kind: 'errbar', key: String(ci), label }));
      const ths = ['<th class="th-idx" data-tcol="all">#</th>', ...hdr.map((label, ci) => `<th class="${AppState.selectedTableCols.has(ci) ? 'col-selected' : ''}" data-tcol="${ci}">${label}</th>`), '<th>删</th>'];
      thead.innerHTML = `<tr class="row-single">${ths.join('')}</tr>`;
      if (AppState.errBarRows.length === 0) {
        tbody.innerHTML = `<tr><td colspan="${hdr.length + 2}" style="text-align:center;padding:24px;color:#64748b;">暂无误差棒数据：请在左侧「计算模式 → 误差棒计算」中从峰统计导入或粘贴平行峰值，或点右上角“+加行”。</td></tr>`;
        return;
      }
      const maxRep = Math.max(1, ...AppState.errBarRows.map(r => (r.values || []).length));
      const frag = document.createDocumentFragment();
      AppState.errBarRows.forEach((row, idx) => {
        const st = computeErrBarRowStats(row.values, AppState.errBarScale);
        const tr = document.createElement('tr');
        const tds = [`<td class="td-idx">${idx + 1}</td>`];
        // 条件/X 可编辑
        tds.push(`<td style="text-align:left;"><input type="text" value="${String(row.label).replace(/"/g, '&quot;')}" data-err-label="${row.uid}" style="width:74px;padding:2px 4px;border:1px solid #cbd5e1;border-radius:4px;font-size:11.5px;" /></td>`);
        // 各平行峰值（用科学计数法/精简数字完整显示，支持直接编辑）
        for (let k = 0; k < maxRep; k++) {
          const rawV = row.values && k < row.values.length ? Number(row.values[k]) * (Number(AppState.errBarScale) || 1) : NaN;
          const disp = Number.isFinite(rawV) ? formatScientificNice(rawV) : '';
          tds.push(`<td><input type="text" value="${disp}" data-err-val="${row.uid}" data-err-k="${k}" style="width:86px;padding:2px 4px;border:1px solid #cbd5e1;border-radius:4px;font-size:11.5px;font-family:Consolas,monospace;text-align:right;" /></td>`);
        }
        tds.push(`<td>${st.n}</td>`);
        tds.push(`<td style="font-weight:600;color:#1d4ed8;">${Number.isFinite(st.mean) ? formatScientificNice(st.mean) : '--'}</td>`);
        tds.push(`<td style="font-weight:600;color:#7c3aed;">${Number.isFinite(st.sd) ? formatScientificNice(st.sd) : '--'}</td>`);
        tds.push(`<td>${Number.isFinite(st.rsd) ? st.rsd.toFixed(2) + '%' : '--'}</td>`);
        tds.push(`<td style="text-align:center;"><button class="btn btn-xs btn-danger" data-err-del="${row.uid}">删</button></td>`);
        tr.innerHTML = tds.join('');
        frag.appendChild(tr);
      });
      tbody.appendChild(frag);
    }

    /** 统一画布视图与右侧功能标签页联动注册表（以后新增功能只需在此登记即可自动联动） */
    const RIGHT_TAB_PLOT_MAP = {
      data: 'curve',
      stats: 'curve',
      sigma: 'curve',
      lod: 'lod',
      errbar: 'errbar'
    };
    const PLOT_VIEW_META = {
      curve:  { label: '曲线图',    defaultTab: 'data',   hint: '滚轮缩放 · 右键/空格平移视图 · Ctrl+Z 撤销 · Ctrl+Y 恢复' },
      split:  { label: '分屏联动',  defaultTab: 'lod',    hint: '左侧编辑曲线实时刷新右侧 R²；右侧按住紫点上下拖直接调对应曲线峰高，单击定位曲线，双击剔除/恢复' },
      lod:    { label: 'LOD拟合图', defaultTab: 'lod',    hint: '按住紫点上下拖动直接联动调峰高；单击剔除/恢复参与拟合；右侧表格实时显示残差偏离度' },
      errbar: { label: '误差棒图',  defaultTab: 'errbar', hint: '右侧「误差棒」表展示全部原始平行值与 Mean ± SD (STDEV.S)，可一键复制 3 列到 Origin 绘图' }
    };

    function setPlotView(viewKey, syncTab = true) {
      const target = PLOT_VIEW_META[viewKey] ? viewKey : 'curve';
      AppState.plotView = target;
      const isSplit = target === 'split';
      if (dom.splitLodPane) dom.splitLodPane.style.display = isSplit ? 'flex' : 'none';
      if (dom.splitPlotResizer) dom.splitPlotResizer.style.display = isSplit ? '' : 'none';
      if (dom.plotViewTabs) {
        dom.plotViewTabs.querySelectorAll('[data-pview]').forEach(btn => {
          const isAct = btn.dataset.pview === target;
          btn.className = 'seg-tab' + (isAct ? (target === 'curve' ? ' active' : ' active-calc') : '');
        });
      }
      if (dom.canvasSubHint) dom.canvasSubHint.textContent = PLOT_VIEW_META[target].hint;
      if (dom.canvasNavTools) dom.canvasNavTools.style.display = (target === 'curve' || isSplit) ? '' : 'none';
      hideCoordTooltip();
      renderPlotGroupFilterBar();
      if (isSplit && AppState.lodRows.length === 0) {
        if (AppState.errBarRows.length > 0 && dom.btnImportLodFromErrBar) dom.btnImportLodFromErrBar.click();
        else if (AppState.peakStats.length > 0 && dom.btnImportFromStats) dom.btnImportFromStats.click();
      }
      if (syncTab) {
        if (target === 'curve') {
          if (RIGHT_TAB_PLOT_MAP[AppState.rightTab] && RIGHT_TAB_PLOT_MAP[AppState.rightTab] !== 'curve') switchRightTab('data', false);
        } else if (PLOT_VIEW_META[target].defaultTab && AppState.rightTab !== PLOT_VIEW_META[target].defaultTab) {
          switchRightTab(PLOT_VIEW_META[target].defaultTab, false);
        }
      }
      updateCanvasCursor();
      updateCoordReadout();
      renderPlot();
    }

    function switchRightTab(tab, syncPlot = true) {
      AppState.rightTab = tab;
      AppState.selectedTableCols.clear(); AppState.lastClickedTableCol = -1;
      dom.tabDataTable.className = 'seg-tab' + (tab === 'data' ? ' active' : '');
      dom.tabStatTable.className = 'seg-tab' + (tab === 'stats' ? ' active-stat' : '');
      dom.tabSigmaTable.className = 'seg-tab' + (tab === 'sigma' ? ' active-calc' : '');
      dom.tabLodTable.className = 'seg-tab' + (tab === 'lod' ? ' active-calc' : '');
      dom.tabErrBarTable.className = 'seg-tab' + (tab === 'errbar' ? ' active-calc' : '');
      dom.dataTableControls.style.display = tab === 'data' ? '' : 'none';
      dom.statTableControls.style.display = tab === 'stats' ? '' : 'none';
      dom.sigmaTableControls.style.display = tab === 'sigma' ? '' : 'none';
      dom.lodTableControls.style.display = tab === 'lod' ? '' : 'none';
      dom.errBarTableControls.style.display = tab === 'errbar' ? '' : 'none';
      renderDataTable();
      if (syncPlot) setPlotView(RIGHT_TAB_PLOT_MAP[tab] || 'curve', false);
    }

    function renderDataTable() {
      dom.tabStatTable.textContent = `峰统计(${AppState.peakStats.length})`;
      const sigCount = (AppState.sigmaPickMode === 'multi_ep' && AppState.sigmaMultiResults && AppState.sigmaMultiResults.length > 0)
        ? AppState.sigmaMultiResults.length : AppState.sigmaPoints.length;
      dom.tabSigmaTable.textContent = `σ计算(${sigCount})`;
      dom.tabLodTable.textContent = `LOD(${AppState.lodRows.length})`;
      dom.tabErrBarTable.textContent = `误差棒(${AppState.errBarRows.length})`;

      if (AppState.rightTab === 'stats') { renderStatsTable(); return; }
      if (AppState.rightTab === 'sigma') { renderSigmaTable(); return; }
      if (AppState.rightTab === 'lod') { renderLodTable(); return; }
      if (AppState.rightTab === 'errbar') { renderErrBarTable(); return; }

      const origN = getRowCount(), n = getMaxRowCount(), thead = dom.dataTableHead, tbody = dom.dataTableBody;
      thead.innerHTML = ''; tbody.innerHTML = '';
      if (n === 0 || AppState.series.length === 0) { dom.tableStats.textContent = '0 行'; return; }

      const showOrig = AppState.showOrigCols, showEdit = AppState.showEditCols;
      if (!showOrig && !showEdit) {
        thead.innerHTML = '<tr class="row-single"><th>提示</th></tr>';
        tbody.innerHTML = '<tr><td style="text-align:center;padding:24px;color:#64748b;">已同时隐藏原始与修改数据，请至少勾选一项显示。</td></tr>';
        AppState.tableCols = []; return;
      }

      const tCols = [], gCells = ['<th class="th-idx" rowspan="2" data-tcol="all" title="点击全选/取消全选">#</th>'], subCells = [];

      AppState.series.forEach((s, sIdx) => {
        const isAct = sIdx === AppState.activeSeriesIdx, sepG = sIdx > 0 ? ' sep-group-left' : '';
        const kinds = [];
        if (s.isSimulated) {
          // 平行曲线无原始采集列，仅展示 平行 X / 平行 Y（2 列）
          kinds.push({ kind: 'editX', sub: '平行 X', isOrig: false }, { kind: 'editY', sub: '平行 Y', isOrig: false });
        } else {
          if (showOrig) kinds.push({ kind: 'origX', sub: '原 X', isOrig: true }, { kind: 'origY', sub: '原 Y', isOrig: true });
          if (showEdit) kinds.push({ kind: 'editX', sub: '副 X', isOrig: false }, { kind: 'editY', sub: '副 Y', isOrig: false });
        }
        gCells.push(`<th colspan="${kinds.length}" data-gidx="${sIdx}" class="${isAct ? 'th-group-active' : ''}${sepG}" title="点分组头选中该组全部可见列">${s.name}${isAct ? ' ★' : ''}</th>`);
        kinds.forEach((item, localIdx) => {
          const ci = tCols.length;
          const sepCls = (localIdx === 0 && sIdx > 0) ? ' sep-group-left' : (!s.isSimulated && showOrig && showEdit && localIdx === 2 ? ' sep-orig-edit' : '');
          tCols.push({ sIdx, kind: item.kind, label: `${s.name}_${item.sub.replace(' ', '')}`, sub: item.sub, isOrig: item.isOrig, sepCls });
          const isSel = AppState.selectedTableCols.has(ci);
          subCells.push(`<th class="${item.isOrig ? 'th-orig' : 'th-edit'}${isSel ? ' col-selected' : ''}${sepCls}" data-tcol="${ci}">${item.sub}</th>`);
        });
      });
      AppState.tableCols = tCols;
      thead.innerHTML = `<tr class="row-group">${gCells.join('')}</tr><tr class="row-sub">${subCells.join('')}</tr>`;

      let totalModRows = 0; const rowsToShow = [];
      for (let r = 0; r < n; r++) {
        let rowMod = false;
        for (const s of AppState.series) if (isSeriesRowModified(s, r)) { rowMod = true; break; }
        if (rowMod) totalModRows++;
        if (AppState.onlyModifiedRows && !rowMod) continue;
        rowsToShow.push(r);
      }
      dom.tableStats.textContent = n > origN ? `${n} 行(原${origN}/改${totalModRows})` : `${n} 行(改${totalModRows})`;

      // 建立寻峰最高点 & 空白 σ 点的单元格高亮索引（与导出 Excel 配色一致）
      const peakCellMap = new Map();
      for (const st of AppState.peakStats) peakCellMap.set(`${st.seriesIdx},${st.rowIdx}`, st.groupName);
      const sigmaCellSet = new Set();
      for (const p of AppState.sigmaPoints) sigmaCellSet.add(`${p.seriesIdx},${p.rowIdx}`);

      const cellRect = getTableCellRect();
      const limit = 1500, frag = document.createDocumentFragment();
      for (const r of rowsToShow.slice(0, limit)) {
        const isRowSel = AppState.selectedTableRows.has(r);
        const tr = document.createElement('tr');
        if (isRowSel) tr.className = 'tr-row-selected';
        const tds = [`<td class="td-idx${isRowSel ? ' row-selected' : ''}" data-idx-row="${r}" title="点击选中整行（Ctrl多选 / Shift连选，Delete 删当前激活曲线对应点）">${r + 1}</td>`];
        tCols.forEach((tc, ci) => {
          const s = AppState.series[tc.sIdx];
          let text = '', isMod = false;
          const hasOrig = (s.xCol < 0 && s.yCol < 0) ? (r < s.origX.length) : (r < origN && r < s.origX.length);
          const hasCur = r < s.curX.length;
          if (tc.kind === 'origX') text = hasOrig ? getFormattedOrigVal(s, r, 'x') : '';
          else if (tc.kind === 'origY') text = hasOrig ? getFormattedOrigVal(s, r, 'y') : '';
          else if (tc.kind === 'editX') { text = hasCur ? getFormattedSeriesVal(s, r, 'x') : ''; isMod = hasCur && (r >= s.origX.length || isValModified(s.origX[r], s.curX[r])); }
          else { text = hasCur ? getFormattedSeriesVal(s, r, 'y') : ''; isMod = hasCur && (r >= s.origY.length || isValModified(s.origY[r], s.curY[r])); }
          const isSel = AppState.selectedTableCols.has(ci);
          const inCellRect = cellRect && r >= cellRect.rMin && r <= cellRect.rMax && ci >= cellRect.cMin && ci <= cellRect.cMax;
          const sepCls = tc.sepCls || '';
          const cellKey = `${tc.sIdx},${r}`;
          const peakGroup = peakCellMap.get(cellKey);
          const isSigma = sigmaCellSet.has(cellKey);
          const markCls = peakGroup ? ' cell-peak' : (isSigma ? ' cell-sigma' : '');
          const cls = `${tc.isOrig ? 'td-orig' : 'td-edit'}${isSel ? ' col-selected' : ''}${inCellRect ? ' cell-range-selected' : ''}${isMod ? ' cell-modified' : ''}${markCls}${sepCls}`;
          const tip = peakGroup ? `寻峰最高点：${peakGroup}` : (isSigma ? '空白 σ 样本点' : (tc.isOrig ? '可框选复制' : '可框选复制/粘贴，双击手改'));
          const attrs = tc.isOrig
            ? ` data-trow="${r}" data-tcol="${ci}" data-sidx="${tc.sIdx}" title="${tip}"`
            : ` data-trow="${r}" data-tcol="${ci}" data-row="${r}" data-sidx="${tc.sIdx}" data-axis="${tc.kind === 'editX' ? 'x' : 'y'}" title="${tip}"`;
          tds.push(`<td class="${cls}"${attrs}>${text}</td>`);
        });
        tr.innerHTML = tds.join(''); frag.appendChild(tr);
      }
      if (rowsToShow.length > limit) {
        const tr = document.createElement('tr');
        tr.innerHTML = `<td colspan="${tCols.length + 1}" style="text-align:center;color:#64748b;padding:8px;">仅展示前 ${limit} 行（共 ${rowsToShow.length} 行）</td>`;
        frag.appendChild(tr);
      }
      tbody.appendChild(frag);
    }

    function renderStatsTable() {
      const thead = dom.dataTableHead, tbody = dom.dataTableBody; thead.innerHTML = ''; tbody.innerHTML = '';
      const sorted = getSortedPeakStats(); dom.tableStats.textContent = `${sorted.length} 条`;
      const statCols = [{ key: 'groupName', label: '峰组' }, { key: 'seriesName', label: '曲线' }, { key: 'xStr', label: '峰位 X' }, { key: 'yStr', label: '峰高 Y' }, { key: 'rowNum', label: '行号#' }];
      AppState.tableCols = statCols.map(c => ({ kind: 'stat', key: c.key, label: c.label }));
      const ths = ['<th class="th-idx" data-tcol="all">#</th>', ...statCols.map((c, ci) => `<th class="${AppState.selectedTableCols.has(ci) ? 'col-selected' : ''}" data-tcol="${ci}">${c.label}</th>`), '<th>操作</th>'];
      thead.innerHTML = `<tr class="row-single">${ths.join('')}</tr>`;
      if (sorted.length === 0) { tbody.innerHTML = '<tr><td colspan="7" style="text-align:center;padding:24px;color:#64748b;">暂无峰统计记录：请切到「统计模式」框选峰区间或手动选点。</td></tr>'; return; }
      const frag = document.createDocumentFragment();
      sorted.forEach((st, idx) => {
        const s = AppState.series[st.seriesIdx], tr = document.createElement('tr');
        if (st.uid === AppState.editingStatUid) tr.className = 'stat-row-editing';
        const vals = [st.groupName, s ? s.name : `曲线${st.seriesIdx + 1}`, st.xStr, st.yStr, String(st.rowIdx + 1)];
        const tds = [`<td class="td-idx">${idx + 1}</td>`, ...vals.map((v, ci) => `<td class="${AppState.selectedTableCols.has(ci) ? 'col-selected' : ''}" ${ci <= 1 ? 'style="text-align:left;"' : ''}>${v}</td>`)];
        tds.push(`<td style="text-align:center;"><button class="btn btn-xs" data-stat-repick="${st.uid}">重选</button> <button class="btn btn-xs btn-danger" data-stat-del="${st.uid}">删</button></td>`);
        tr.innerHTML = tds.join(''); frag.appendChild(tr);
      });
      tbody.appendChild(frag);
    }

    function renderSigmaTable() {
      const thead = dom.dataTableHead, tbody = dom.dataTableBody; thead.innerHTML = ''; tbody.innerHTML = '';
      if (AppState.sigmaPickMode === 'multi_ep' && Array.isArray(AppState.sigmaMultiResults) && AppState.sigmaMultiResults.length > 0) {
        dom.tableStats.textContent = `${AppState.sigmaMultiResults.length} 目标电位`;
        const cols = [
          { key: 'label', label: '目标物' },
          { key: 'epStr', label: '电位 Ep (V)' },
          { key: 'nStr', label: 'N' },
          { key: 'meanStr', label: `均值 ȳ (${AppState.sigmaUnit})` },
          { key: 'sigmaStr', label: `σ (${AppState.sigmaUnit})` },
          { key: 'rsdStr', label: 'RSD%' }
        ];
        AppState.tableCols = cols.map(c => ({ kind: 'sigma_multi', key: c.key, label: c.label }));
        thead.innerHTML = `<tr class="row-single"><th class="th-idx">#</th>${cols.map(c => `<th>${c.label}</th>`).join('')}</tr>`;
        const frag = document.createDocumentFragment();
        AppState.sigmaMultiResults.forEach((r, idx) => {
          const tr = document.createElement('tr');
          tr.innerHTML = `<td class="td-idx">${idx + 1}</td><td style="text-align:left;font-weight:600;">${escapeHtml(r.label)}</td><td>${r.ep >= 0 ? '+' : ''}${Number(r.ep).toFixed(3)}</td><td>${r.n}</td><td>${formatScientificNice(r.mean)}</td><td style="font-weight:700;color:#6d28d9;">${formatScientificNice(r.sigma)}</td><td>${r.rsdPct.toFixed(2)}%</td>`;
          frag.appendChild(tr);
        });
        tbody.appendChild(frag);
        return;
      }
      dom.tableStats.textContent = `${AppState.sigmaPoints.length} 点`;
      const cols = [{ key: 'seriesName', label: '空白曲线' }, { key: 'xStr', label: '电位/X' }, { key: 'yStr', label: `响应 Y (${AppState.sigmaUnit})` }, { key: 'rowNum', label: '行号#' }];
      AppState.tableCols = cols.map(c => ({ kind: 'sigma', key: c.key, label: c.label }));
      const ths = ['<th class="th-idx" data-tcol="all">#</th>', ...cols.map((c, ci) => `<th class="${AppState.selectedTableCols.has(ci) ? 'col-selected' : ''}" data-tcol="${ci}">${c.label}</th>`), '<th>删</th>'];
      thead.innerHTML = `<tr class="row-single">${ths.join('')}</tr>`;
      if (AppState.sigmaPoints.length === 0) {
        tbody.innerHTML = '<tr><td colspan="6" style="text-align:center;padding:24px;color:#64748b;">暂无空白样本点：请在左侧「计算模式 → 计算 σ」中框选或点击空白曲线取数。</td></tr>';
        return;
      }
      const frag = document.createDocumentFragment();
      AppState.sigmaPoints.forEach((p, idx) => {
        const tr = document.createElement('tr'), vals = [p.seriesName, p.xStr, p.yStr, String(p.rowIdx + 1)];
        const tds = [`<td class="td-idx">${idx + 1}</td>`, ...vals.map((v, ci) => `<td class="${AppState.selectedTableCols.has(ci) ? 'col-selected' : ''}" ${ci === 0 ? 'style="text-align:left;"' : ''}>${v}</td>`), `<td style="text-align:center;"><button class="btn btn-xs btn-danger" data-sigma-del="${p.uid}">删</button></td>`];
        tr.innerHTML = tds.join(''); frag.appendChild(tr);
      });
      const stats = computeSampleStats(AppState.sigmaPoints.map(p => p.yVal));
      if (stats) {
        const tr = document.createElement('tr'); tr.className = 'summary-row';
        tr.innerHTML = `<td class="td-idx">Σ</td><td style="text-align:left;">N=${stats.n}</td><td>ȳ=${formatScientificNice(stats.mean)}</td><td>σ=${formatScientificNice(stats.sigma)}</td><td>RSD ${stats.rsd.toFixed(2)}%</td><td></td>`;
        frag.appendChild(tr);
      }
      tbody.appendChild(frag);
    }

    function renderLodTable() {
      const thead = dom.dataTableHead, tbody = dom.dataTableBody; thead.innerHTML = ''; tbody.innerHTML = '';
      dom.tableStats.textContent = `${AppState.lodRows.length} 行`;
      const cols = [
        { key: 'conc', label: `浓度 C (${AppState.lodConcUnit})` },
        { key: 'yStr', label: '响应值 Y (Mean)' },
        { key: 'sdStr', label: '误差棒 ±SD' },
        { key: 'yHat', label: '拟合 Ŷ' },
        { key: 'resid', label: '偏离 (Y−Ŷ)' },
        { key: 'source', label: '来源' }
      ];
      AppState.tableCols = cols.map(c => ({ kind: 'lod', key: c.key, label: c.label }));
      const ths = ['<th class="th-idx" data-tcol="all">#</th>', '<th>拟合</th>', ...cols.map((c, ci) => `<th class="${AppState.selectedTableCols.has(ci) ? 'col-selected' : ''}" data-tcol="${ci}">${c.label}</th>`), '<th>删</th>'];
      thead.innerHTML = `<tr class="row-single">${ths.join('')}</tr>`;
      if (AppState.lodRows.length === 0) {
        tbody.innerHTML = '<tr><td colspan="9" style="text-align:center;padding:24px;color:#64748b;">暂无校准数据：点击左侧“从误差棒导入”或“从峰统计导入”，或点右上角“+加行”。</td></tr>';
        return;
      }
      const fit = AppState.lodFitResult, frag = document.createDocumentFragment();
      const residAbsList = [];
      if (fit) {
        for (const r of AppState.lodRows) {
          if (!r.enabled || Number.isNaN(r.conc) || Number.isNaN(r.yVal)) continue;
          const yh = evalLodYHat(fit, r.conc);
          if (Number.isFinite(yh)) residAbsList.push({ uid: r.uid, abs: Math.abs(r.yVal - yh) });
        }
        residAbsList.sort((a, b) => b.abs - a.abs);
      }
      const lodGroups = getDistinctCalcGroups('lod');
      const isMultiLod = lodGroups.length >= 2;
      const lodGroupColMap = new Map();
      lodGroups.forEach((g, gi) => lodGroupColMap.set(g, MULTI_TARGET_PALETTE[gi % MULTI_TARGET_PALETTE.length]));
      const multiFitMap = new Map((AppState.lodMultiFitResults || []).map(m => [m.group, m.fit]));
      const topOutlierUids = new Set(residAbsList.slice(0, 2).filter(x => x.abs > 1e-18).map(x => x.uid));
      AppState.lodRows.forEach((row, idx) => {
        const gName = inferGroupAndCondFromRow(row).group;
        const rowFit = (isMultiLod && multiFitMap.has(gName)) ? multiFitMap.get(gName) : fit;
        const yHatNum = (rowFit && !Number.isNaN(row.conc)) ? evalLodYHat(rowFit, row.conc) : NaN;
        const yHat = Number.isFinite(yHatNum) ? formatScientificNice(yHatNum) : '--';
        const residNum = (Number.isFinite(yHatNum) && Number.isFinite(row.yVal)) ? (row.yVal - yHatNum) : NaN;
        const residStr = Number.isFinite(residNum) ? `${residNum >= 0 ? '+' : ''}${formatScientificNice(residNum)}` : '--';
        const isOutlier = row.enabled && topOutlierUids.has(row.uid) && rowFit && rowFit.r2 < 0.995;
        const residStyle = isOutlier ? 'background:#fef2f2;color:#dc2626;font-weight:700;' : (Number.isFinite(residNum) ? (residNum >= 0 ? 'color:#b45309;' : 'color:#2563eb;') : 'color:#94a3b8;');
        const sdValStr = (Number.isFinite(row.sd) && row.sd >= 0) ? formatScientificNice(row.sd) : '';
        const gBadge = (isMultiLod && gName)
          ? `<span style="display:inline-block;padding:0 4px;margin-right:3px;border-radius:3px;font-size:10px;font-weight:700;color:#fff;background:${lodGroupColMap.get(gName) || '#64748b'};">${escapeHtml(gName)}</span>`
          : '';
        const tr = document.createElement('tr');
        tr.innerHTML = `
          <td class="td-idx">${idx + 1}</td>
          <td style="text-align:center;"><input type="checkbox" data-lod-en="${row.uid}" ${row.enabled ? 'checked' : ''} /></td>
          <td class="${AppState.selectedTableCols.has(0) ? 'col-selected' : ''}"><div style="display:flex;align-items:center;justify-content:flex-end;">${gBadge}<input class="cell-input" style="${isMultiLod ? 'width:62px;' : ''}" type="number" step="any" data-lod-c="${row.uid}" value="${Number.isNaN(row.conc) ? '' : row.conc}" placeholder="输浓度" /></div></td>
          <td class="${AppState.selectedTableCols.has(1) ? 'col-selected' : ''}"><input class="cell-input" type="text" data-lod-y="${row.uid}" value="${row.yStr || (Number.isNaN(row.yVal) ? '' : row.yVal)}" /></td>
          <td class="${AppState.selectedTableCols.has(2) ? 'col-selected' : ''}"><input class="cell-input" type="text" data-lod-sd="${row.uid}" value="${sdValStr}" placeholder="--" /></td>
          <td class="${AppState.selectedTableCols.has(3) ? 'col-selected' : ''}">${yHat}</td>
          <td class="${AppState.selectedTableCols.has(4) ? 'col-selected' : ''}" style="${residStyle}" title="${isOutlier ? '偏离拟合线较大的点，可在分屏右侧直拖该紫点调整' : ''}">${residStr}</td>
          <td class="${AppState.selectedTableCols.has(5) ? 'col-selected' : ''}" style="text-align:left;color:#64748b;">${row.source || ''}</td>
          <td style="text-align:center;"><button class="btn btn-xs btn-danger" data-lod-del="${row.uid}">删</button></td>
        `;
        frag.appendChild(tr);
      });
      if (fit) {
        const tr1 = document.createElement('tr'); tr1.className = 'summary-row';
        if (fit.piecewise && fit.seg1 && fit.seg2) {
          tr1.innerHTML = `<td class="td-idx">Fit</td><td colspan="8" style="text-align:left;">双段分界 C=${fit.splitConc} | 低段 R₁²=${fit.seg1.r2.toFixed(5)} (S₁=${formatScientificNice(Math.abs(fit.seg1.slope))}) | 高段 R₂²=${fit.seg2.r2.toFixed(5)} (S₂=${formatScientificNice(Math.abs(fit.seg2.slope))}) | LOD=${Number.isFinite(fit.lod) ? formatScientificNice(fit.lod) + ' ' + AppState.lodConcUnit : '待选σ'}</td>`;
        } else {
          tr1.innerHTML = `<td class="td-idx">Fit</td><td colspan="8" style="text-align:left;">斜率 S = ${formatScientificNice(Math.abs(fit.slope))} | 截距 b = ${formatScientificNice(fit.intercept)} | R² = ${fit.r2.toFixed(5)} | LOD = ${Number.isFinite(fit.lod) ? formatScientificNice(fit.lod) + ' ' + AppState.lodConcUnit : '待选σ'} | LOQ = ${Number.isFinite(fit.loq) ? formatScientificNice(fit.loq) + ' ' + AppState.lodConcUnit : '--'}</td>`;
        }
        frag.appendChild(tr1);
      }
      tbody.appendChild(frag);
    }

    function copyTableCols(colIndices, withHeader = true) {
      const cols = [...colIndices].sort((a, b) => a - b).filter(c => c >= 0 && c < AppState.tableCols.length);
      if (cols.length === 0) return;

      if (AppState.rightTab === 'stats') {
        const sorted = getSortedPeakStats(), lines = [];
        if (withHeader) lines.push(cols.map(c => AppState.tableCols[c].label).join('\t'));
        for (const st of sorted) {
          const s = AppState.series[st.seriesIdx], map = { groupName: st.groupName, seriesName: s ? s.name : '', xStr: st.xStr, yStr: st.yStr, rowNum: String(st.rowIdx + 1) };
          lines.push(cols.map(c => map[AppState.tableCols[c].key]).join('\t'));
        }
        copyToClipboard(lines.join('\r\n'), `已复制峰统计表 ${cols.length} 列。`); return;
      }
      if (AppState.rightTab === 'sigma') {
        const lines = [];
        if (withHeader) lines.push(cols.map(c => AppState.tableCols[c].label).join('\t'));
        for (const p of AppState.sigmaPoints) {
          const map = { seriesName: p.seriesName, xStr: p.xStr, yStr: p.yStr, rowNum: String(p.rowIdx + 1) };
          lines.push(cols.map(c => map[AppState.tableCols[c].key]).join('\t'));
        }
        copyToClipboard(lines.join('\r\n'), `已复制 σ 计算表 ${cols.length} 列。`); return;
      }
      if (AppState.rightTab === 'lod') {
        const fit = AppState.lodFitResult, lines = [];
        if (withHeader) lines.push(cols.map(c => AppState.tableCols[c].label).join('\t'));
        for (const r of AppState.lodRows) {
          const yHat = (fit && !Number.isNaN(r.conc)) ? formatScientificNice(fit.slope * r.conc + fit.intercept) : '';
          const sdStr = (Number.isFinite(r.sd) && r.sd >= 0) ? formatScientificNice(r.sd) : '';
          const map = { conc: Number.isNaN(r.conc) ? '' : String(r.conc), yStr: r.yStr || (Number.isNaN(r.yVal) ? '' : String(r.yVal)), sdStr, yHat, source: r.source || '' };
          lines.push(cols.map(c => map[AppState.tableCols[c].key]).join('\t'));
        }
        copyToClipboard(lines.join('\r\n'), `已复制 LOD 表 ${cols.length} 列。`); return;
      }

      if (AppState.rightTab === 'errbar') {
        const m = buildErrBarMatrix();
        const lines = [];
        if (withHeader) lines.push(cols.map(c => m.headerMatrix[0][c] ?? '').join('\t'));
        m.strMatrix.forEach(r => lines.push(cols.map(c => r[c] ?? '').join('\t')));
        copyToClipboard(lines.join('\r\n'), `已复制误差棒表 ${cols.length} 列。`); return;
      }

      const origN = getRowCount(), n = getMaxRowCount(); if (n === 0) return;
      const lines = [];
      if (withHeader) lines.push(cols.map(c => AppState.tableCols[c].label).join('\t'));
      for (let r = 0; r < n; r++) {
        if (AppState.onlyModifiedRows) {
          let rowMod = false;
          for (const s of AppState.series) if (isSeriesRowModified(s, r)) { rowMod = true; break; }
          if (!rowMod) continue;
        }
        lines.push(cols.map(c => {
          const tc = AppState.tableCols[c], s = AppState.series[tc.sIdx];
          if (tc.kind === 'origX') return (r < origN && r < s.origX.length) ? getFormattedOrigVal(s, r, 'x') : '';
          if (tc.kind === 'origY') return (r < origN && r < s.origY.length) ? getFormattedOrigVal(s, r, 'y') : '';
          if (tc.kind === 'editX') return r < s.curX.length ? getFormattedSeriesVal(s, r, 'x') : '';
          return r < s.curY.length ? getFormattedSeriesVal(s, r, 'y') : '';
        }).join('\t'));
      }
      copyToClipboard(lines.join('\r\n'), `已复制 ${cols.length} 列（${lines.length} 行，${withHeader ? '含表头' : '仅数值'}）。`);
    }

    function getTableCellRect() {
      const sel = AppState.tableCellSel;
      if (!sel) return null;
      return {
        rMin: Math.min(sel.r1, sel.r2),
        rMax: Math.max(sel.r1, sel.r2),
        cMin: Math.min(sel.c1, sel.c2),
        cMax: Math.max(sel.c1, sel.c2)
      };
    }

    function applyTableCellSelVisuals() {
      if (!dom.dataTableBody) return;
      const rect = getTableCellRect();
      dom.dataTableBody.querySelectorAll('td.cell-range-selected').forEach(td => td.classList.remove('cell-range-selected'));
      if (!rect) return;
      dom.dataTableBody.querySelectorAll('td[data-trow][data-tcol]').forEach(td => {
        const r = Number(td.dataset.trow), c = Number(td.dataset.tcol);
        if (r >= rect.rMin && r <= rect.rMax && c >= rect.cMin && c <= rect.cMax) {
          td.classList.add('cell-range-selected');
        }
      });
    }

    function ensureEditColsVisible() {
      if (!AppState.showEditCols) {
        AppState.showEditCols = true;
        if (dom.chkShowEditCols) dom.chkShowEditCols.checked = true;
      }
    }

    function resizeSeriesCurLength(s, newLen) {
      if (newLen <= s.curX.length) return;
      const oldLen = s.curX.length;
      const nx = new Float64Array(newLen), ny = new Float64Array(newLen);
      nx.set(s.curX); ny.set(s.curY);
      const stepX = oldLen >= 2 ? (s.curX[oldLen - 1] - s.curX[oldLen - 2]) : 0.01;
      const lastX = oldLen >= 1 ? s.curX[oldLen - 1] : 0;
      const lastY = oldLen >= 1 ? s.curY[oldLen - 1] : 0;
      for (let i = oldLen; i < newLen; i++) {
        nx[i] = lastX + stepX * (i - oldLen + 1);
        ny[i] = lastY;
      }
      s.curX = nx; s.curY = ny;
    }

    function addTableRows(count = 1) {
      if (AppState.rightTab !== 'data') return;
      const nAdd = Math.max(1, Math.min(500, Math.floor(Number(count) || 1)));
      if (AppState.series.length === 0) {
        AppState.layoutMode = 'xyxy';
        if (dom.selLayoutMode) dom.selLayoutMode.value = 'xyxy';
        if (dom.manualColBox) dom.manualColBox.style.display = 'none';
        if (dom.seriesListBox) dom.seriesListBox.style.display = '';
        const initX = new Float64Array(nAdd), initY = new Float64Array(nAdd);
        for (let i = 0; i < nAdd; i++) { initX[i] = i * 0.01; initY[i] = 0; }
        AppState.series.push({
          id: `manual_${Date.now()}`,
          name: '新曲线_1',
          xCol: -1, yCol: -1,
          color: PALETTE[0],
          visible: true, isSimulated: false, simBaseId: '',
          origX: new Float64Array(initX), origY: new Float64Array(initY),
          curX: initX, curY: initY
        });
        AppState.activeSeriesIdx = 0;
        AppState.selectedSeriesIds = new Set([AppState.series[0].id]);
        ensureEditColsVisible();
        resetView();
        refreshAll();
        setStatus(`已新建曲线「新曲线_1」并添加 ${nAdd} 行数据（可直接双击修改或粘贴 Excel/Origin 数据）。`);
        return;
      }
      const targetIdxs = getSelectedSeriesIndices('active');
      if (targetIdxs.length === 0) return;
      let insertAt = -1;
      const rect = getTableCellRect();
      if (AppState.selectedTableRows.size > 0) {
        insertAt = Math.max(...Array.from(AppState.selectedTableRows)) + 1;
      } else if (rect) {
        insertAt = rect.rMax + 1;
      }
      pushHistoryBatch(`数据表新增 ${nAdd} 行`, targetIdxs);
      for (const sIdx of targetIdxs) {
        const s = AppState.series[sIdx];
        if (!s) continue;
        const oldLen = s.curX.length;
        const pos = (insertAt < 0 || insertAt > oldLen) ? oldLen : insertAt;
        const nx = new Float64Array(oldLen + nAdd), ny = new Float64Array(oldLen + nAdd);
        nx.set(s.curX.subarray(0, pos), 0);
        ny.set(s.curY.subarray(0, pos), 0);
        for (let k = 0; k < nAdd; k++) {
          let vx = 0, vy = 0;
          if (pos > 0 && pos < oldLen) {
            const t = (k + 1) / (nAdd + 1);
            vx = s.curX[pos - 1] + (s.curX[pos] - s.curX[pos - 1]) * t;
            vy = s.curY[pos - 1] + (s.curY[pos] - s.curY[pos - 1]) * t;
          } else if (oldLen >= 2) {
            const stepX = pos === 0 ? (s.curX[0] - s.curX[1]) : (s.curX[oldLen - 1] - s.curX[oldLen - 2]);
            const baseIdx = pos === 0 ? 0 : oldLen - 1;
            vx = s.curX[baseIdx] + stepX * (k + 1);
            vy = s.curY[baseIdx];
          } else if (oldLen === 1) {
            vx = s.curX[0] + 0.01 * (k + 1);
            vy = s.curY[0];
          }
          nx[pos + k] = vx; ny[pos + k] = vy;
        }
        nx.set(s.curX.subarray(pos), pos + nAdd);
        ny.set(s.curY.subarray(pos), pos + nAdd);
        s.curX = nx; s.curY = ny;
      }
      ensureEditColsVisible();
      AppState.selectedTableRows.clear();
      const refS = AppState.series[targetIdxs[0]];
      const finalPos = (insertAt < 0 || insertAt > refS.curX.length - nAdd) ? (refS.curX.length - nAdd) : insertAt;
      for (let k = 0; k < nAdd; k++) AppState.selectedTableRows.add(finalPos + k);
      AppState.tableCellSel = null;
      refreshAll();
      setStatus(`已为选中 ${targetIdxs.length} 条曲线插入 ${nAdd} 行新数据（第 #${finalPos + 1} 行起，支持 Ctrl+Z 撤销）。`);
    }

    function getCellDisplayTextByCol(tc, r) {
      const s = AppState.series[tc.sIdx];
      if (!s) return '';
      const origN = getRowCount();
      const hasOrig = (s.xCol < 0 && s.yCol < 0) ? (r < s.origX.length) : (r < origN && r < s.origX.length);
      const hasCur = r < s.curX.length;
      if (tc.kind === 'origX') return hasOrig ? getFormattedOrigVal(s, r, 'x') : '';
      if (tc.kind === 'origY') return hasOrig ? getFormattedOrigVal(s, r, 'y') : '';
      if (tc.kind === 'editX') return hasCur ? getFormattedSeriesVal(s, r, 'x') : '';
      return hasCur ? getFormattedSeriesVal(s, r, 'y') : '';
    }

    function copyTableSelection() {
      if (AppState.rightTab !== 'data') return false;
      const rect = getTableCellRect();
      if (rect) {
        const lines = [];
        for (let r = rect.rMin; r <= rect.rMax; r++) {
          const vals = [];
          for (let c = rect.cMin; c <= rect.cMax; c++) {
            const tc = AppState.tableCols[c];
            vals.push(tc ? getCellDisplayTextByCol(tc, r) : '');
          }
          lines.push(vals.join('\t'));
        }
        copyToClipboard(lines.join('\r\n'), `已复制框选区域（${rect.rMax - rect.rMin + 1} 行 × ${rect.cMax - rect.cMin + 1} 列）。`);
        return true;
      }
      if (AppState.selectedTableRows.size > 0) {
        const rows = Array.from(AppState.selectedTableRows).sort((a, b) => a - b);
        const lines = rows.map(r => AppState.tableCols.map(tc => getCellDisplayTextByCol(tc, r)).join('\t'));
        copyToClipboard(lines.join('\r\n'), `已复制选中的 ${rows.length} 行数据。`);
        return true;
      }
      if (AppState.selectedTableCols.size > 0) {
        copyTableCols(AppState.selectedTableCols, true);
        return true;
      }
      setStatus('请先在表格中框选单元格、点击行号 # 或点击表头列后再复制。');
      return false;
    }

    async function pasteTableSelection(clipTextOpt = null) {
      if (AppState.rightTab !== 'data') return;
      let text = typeof clipTextOpt === 'string' ? clipTextOpt : '';
      if (!text) {
        try { text = await navigator.clipboard.readText(); } catch { text = prompt('请直接粘贴数据（支持 Excel / Origin 制表符或逗号分隔）：') || ''; }
      }
      if (!text || !text.trim()) return;
      const parsedRows = text.replace(/\r\n/g, '\n').replace(/\r/g, '\n').split('\n')
        .map(l => l.trim()).filter(Boolean)
        .map(l => l.split(/\t|,|;|\s+/).map(v => Number(v)))
        .filter(row => row.some(v => !Number.isNaN(v)));
      if (parsedRows.length === 0) { alert('剪贴板中未检测到有效数字。'); return; }

      if (AppState.series.length === 0) {
        AppState.layoutMode = 'xyxy';
        if (dom.selLayoutMode) dom.selLayoutMode.value = 'xyxy';
        if (dom.manualColBox) dom.manualColBox.style.display = 'none';
        if (dom.seriesListBox) dom.seriesListBox.style.display = '';
        const xArr = new Float64Array(parsedRows.length), yArr = new Float64Array(parsedRows.length);
        for (let i = 0; i < parsedRows.length; i++) {
          xArr[i] = Number.isFinite(parsedRows[i][0]) ? parsedRows[i][0] : i;
          yArr[i] = (parsedRows[i].length > 1 && Number.isFinite(parsedRows[i][1])) ? parsedRows[i][1] : xArr[i];
        }
        AppState.series.push({
          id: `paste_tbl_${Date.now()}`, name: '粘贴曲线_1', xCol: -1, yCol: -1,
          color: PALETTE[0], visible: true, isSimulated: false, simBaseId: '',
          origX: new Float64Array(xArr), origY: new Float64Array(yArr), curX: xArr, curY: yArr
        });
        AppState.activeSeriesIdx = 0;
        AppState.selectedSeriesIds = new Set([AppState.series[0].id]);
        ensureEditColsVisible();
        resetView(); refreshAll();
        setStatus(`已粘贴并新建曲线「粘贴曲线_1」（${parsedRows.length} 行）。`);
        return;
      }

      ensureEditColsVisible();
      if (AppState.tableCols.length === 0) renderDataTable();

      const rect = getTableCellRect();
      let startRow = 0;
      let targetCols = [];
      let mappedFromOrig = false;

      const mapColToEdit = (ci) => {
        const tc = AppState.tableCols[ci];
        if (!tc) return null;
        if (!tc.isOrig) return tc;
        mappedFromOrig = true;
        return { sIdx: tc.sIdx, kind: tc.kind === 'origX' ? 'editX' : 'editY' };
      };

      const maxColsInClip = Math.max(...parsedRows.map(r => r.length));
      if (rect) {
        startRow = rect.rMin;
        const cCount = Math.max(rect.cMax - rect.cMin + 1, maxColsInClip);
        for (let k = 0; k < cCount; k++) {
          const ci = rect.cMin + k;
          if (ci < AppState.tableCols.length) targetCols.push(mapColToEdit(ci));
        }
      } else if (AppState.selectedTableRows.size > 0) {
        startRow = Math.min(...Array.from(AppState.selectedTableRows));
        const sIdx = Math.max(0, Math.min(AppState.series.length - 1, AppState.activeSeriesIdx));
        targetCols = [{ sIdx, kind: 'editX' }, { sIdx, kind: 'editY' }].slice(0, Math.max(1, maxColsInClip));
      } else if (AppState.selectedTableCols.size > 0) {
        startRow = 0;
        const selCols = Array.from(AppState.selectedTableCols).sort((a, b) => a - b);
        targetCols = selCols.map(mapColToEdit).filter(Boolean);
      } else {
        const sIdx = Math.max(0, Math.min(AppState.series.length - 1, AppState.activeSeriesIdx));
        const s = AppState.series[sIdx];
        startRow = s ? s.curX.length : 0;
        targetCols = maxColsInClip >= 2 ? [{ sIdx, kind: 'editX' }, { sIdx, kind: 'editY' }] : [{ sIdx, kind: 'editY' }];
      }

      targetCols = targetCols.filter(Boolean);
      if (targetCols.length === 0) { alert('未找到可粘贴的目标列。'); return; }

      const touchedSeries = Array.from(new Set(targetCols.map(t => t.sIdx)));
      pushHistoryBatch(`数据表粘贴 ${parsedRows.length} 行`, touchedSeries);
      for (const sIdx of touchedSeries) {
        const s = AppState.series[sIdx];
        if (s && startRow + parsedRows.length > s.curX.length) {
          resizeSeriesCurLength(s, startRow + parsedRows.length);
        }
      }
      for (let r = 0; r < parsedRows.length; r++) {
        const destR = startRow + r;
        targetCols.forEach((tc, k) => {
          const val = parsedRows[r][k];
          if (val === undefined || Number.isNaN(val)) return;
          const s = AppState.series[tc.sIdx];
          if (!s || destR >= s.curX.length) return;
          if (tc.kind === 'editX') s.curX[destR] = val;
          else s.curY[destR] = val;
        });
      }
      refreshAll();
      setStatus(`已粘贴 ${parsedRows.length} 行 × ${Math.min(targetCols.length, maxColsInClip)} 列（从第 #${startRow + 1} 行起${mappedFromOrig ? '，已自动写入对应副X/副Y以保护原始数据' : ''}）。`);
    }

    function deleteTableSelection() {
      if (AppState.rightTab !== 'data') return false;
      // 1. 选中整行：默认仅删除当前激活/选中曲线的对应行点
      if (AppState.selectedTableRows.size > 0) {
        const rowsSet = new Set(AppState.selectedTableRows);
        const targetIdxs = getSelectedSeriesIndices('active');
        if (targetIdxs.length === 0) return false;
        pushHistoryBatch(`删除选中 ${rowsSet.size} 行数据点`, targetIdxs);
        let removedTotal = 0;
        for (const sIdx of targetIdxs) {
          const s = AppState.series[sIdx];
          if (!s) continue;
          const keepX = [], keepY = [];
          for (let i = 0; i < s.curX.length; i++) {
            if (!rowsSet.has(i)) { keepX.push(s.curX[i]); keepY.push(s.curY[i]); }
            else removedTotal++;
          }
          if (keepX.length === 0) {
            alert(`曲线「${s.name}」至少需保留 1 个数据点，已跳过全清空。`);
            continue;
          }
          s.curX = Float64Array.from(keepX);
          s.curY = Float64Array.from(keepY);
        }
        ensureEditColsVisible();
        AppState.selectedTableRows.clear();
        AppState.lastClickedTableRow = -1;
        refreshAll();
        setStatus(`已从当前选中的 ${targetIdxs.length} 条曲线中删除 ${rowsSet.size} 行数据点（共移除 ${removedTotal} 点，可 Ctrl+Z 撤销）。`);
        return true;
      }
      // 2. 选中单元格区域：删除区域所涉曲线的对应行数据点（成对移除防断线）
      const rect = getTableCellRect();
      if (rect) {
        const sIdxSet = new Set();
        for (let c = rect.cMin; c <= rect.cMax; c++) {
          const tc = AppState.tableCols[c];
          if (tc) sIdxSet.add(tc.sIdx);
        }
        const targetIdxs = Array.from(sIdxSet);
        if (targetIdxs.length === 0) return false;
        const delCount = rect.rMax - rect.rMin + 1;
        pushHistoryBatch(`删除框选区 ${delCount} 行数据点`, targetIdxs);
        for (const sIdx of targetIdxs) {
          const s = AppState.series[sIdx];
          if (!s) continue;
          const keepX = [], keepY = [];
          for (let i = 0; i < s.curX.length; i++) {
            if (i < rect.rMin || i > rect.rMax) { keepX.push(s.curX[i]); keepY.push(s.curY[i]); }
          }
          if (keepX.length === 0) {
            alert(`曲线「${s.name}」至少需保留 1 个数据点，已跳过全清空。`);
            continue;
          }
          s.curX = Float64Array.from(keepX);
          s.curY = Float64Array.from(keepY);
        }
        ensureEditColsVisible();
        AppState.tableCellSel = null;
        refreshAll();
        setStatus(`已删除框选区间涉及的 ${targetIdxs.length} 条曲线第 #${rect.rMin + 1}–#${rect.rMax + 1} 行数据点（可 Ctrl+Z 撤销）。`);
        return true;
      }
      // 3. 选中整列：折叠移除对应曲线（可恢复）
      if (AppState.selectedTableCols.size > 0) {
        const sIdxSet = new Set();
        for (const ci of AppState.selectedTableCols) {
          const tc = AppState.tableCols[ci];
          if (tc) sIdxSet.add(tc.sIdx);
        }
        const idxs = Array.from(sIdxSet);
        if (idxs.length > 0) {
          archiveSelectedSeries(idxs);
          return true;
        }
      }
      setStatus('请先点击行号 # 选中行、框选单元格或选中表头列后再删除。');
      return false;
    }

    async function pasteIntoSelectedEditCol() {
      await pasteTableSelection();
    }

    function cutAndResetSelectedCols() {
      if (AppState.rightTab !== 'data') return;
      const cols = Array.from(AppState.selectedTableCols).sort((a, b) => a - b); if (cols.length === 0) return;
      copyTableCols(cols, false);
      let resetCount = 0; const touched = new Set();
      for (const ci of cols) {
        const tc = AppState.tableCols[ci]; if (!tc || tc.isOrig) continue;
        if (!touched.has(tc.sIdx)) { pushHistory(`还原列 (${tc.label})`, tc.sIdx); touched.add(tc.sIdx); }
        const s = AppState.series[tc.sIdx];
        if (tc.kind === 'editX') s.curX = new Float64Array(s.origX); else s.curY = new Float64Array(s.origY);
        resetCount++;
      }
      if (resetCount > 0) { setStatus(`已复制并将 ${resetCount} 个修改列还原为原始值。`); refreshAll(); }
    }

    function updateActionButtons() {
      const hasData = getMaxRowCount() > 0, hLen = AppState.history.length, rLen = AppState.redoStack.length;
      dom.btnUndo.disabled = hLen === 0; dom.btnRedo.disabled = rLen === 0;
      dom.btnUndo.textContent = hLen > 0 ? `撤销 (${hLen})` : '撤销';
      dom.btnRedo.textContent = rLen > 0 ? `恢复 (${rLen})` : '恢复';
      dom.btnUndo.title = hLen > 0 ? `撤销：${AppState.history[hLen - 1].label}` : '撤销 (Ctrl+Z)';
      dom.btnRedo.title = rLen > 0 ? `恢复：${AppState.redoStack[rLen - 1].label}` : '恢复 (Ctrl+Y)';
      // 更新单曲线独立撤销/恢复按钮状态
      const actSer = AppState.series[AppState.activeSeriesIdx];
      const sh = actSer ? countSeriesHistorySteps(AppState.activeSeriesIdx) : { undoCnt: 0, redoCnt: 0 };
      if (dom.lblActiveSeriesHist) {
        dom.lblActiveSeriesHist.textContent = actSer ? `单线：${actSer.name}` : '单曲线撤/复';
        dom.lblActiveSeriesHist.title = actSer ? `仅撤销/恢复「${actSer.name}」的操作，不影响其他曲线 (Alt+Z / Alt+Y)` : '单曲线撤/复';
      }
      if (dom.btnUndoActiveSeries) {
        dom.btnUndoActiveSeries.disabled = sh.undoCnt === 0;
        dom.btnUndoActiveSeries.textContent = sh.undoCnt > 0 ? `撤此线(${sh.undoCnt})` : '撤此线';
      }
      if (dom.btnRedoActiveSeries) {
        dom.btnRedoActiveSeries.disabled = sh.redoCnt === 0;
        dom.btnRedoActiveSeries.textContent = sh.redoCnt > 0 ? `复此线(${sh.redoCnt})` : '复此线';
      }
      if (dom.ctxSeriesUndo) {
        dom.ctxSeriesUndo.disabled = sh.undoCnt === 0;
        dom.ctxSeriesUndo.innerHTML = `${sh.undoCnt > 0 ? `单独撤销此曲线 (${sh.undoCnt})` : '单独撤销此曲线'}<span class="shortcut">Alt+Z</span>`;
      }
      if (dom.ctxSeriesRedo) {
        dom.ctxSeriesRedo.disabled = sh.redoCnt === 0;
        dom.ctxSeriesRedo.innerHTML = `${sh.redoCnt > 0 ? `单独恢复此曲线 (${sh.redoCnt})` : '单独恢复此曲线'}<span class="shortcut">Alt+Y</span>`;
      }
      dom.btnResetData.disabled = !hasData;
      dom.btnExportMenu.disabled = !hasData && AppState.lodRows.length === 0 && AppState.savedSigmas.length === 0 && AppState.errBarRows.length === 0;
      updatePeakShiftControls();
      updateMoveControls();
    }

    function checkPointBloatAlert() {
      const banner = document.getElementById('pointBloatBanner');
      const txtEl = document.getElementById('pointBloatText');
      if (!banner || !txtEl) return;
      const bloated = [];
      (AppState.series || []).forEach((s, idx) => {
        const curN = s && s.curX ? s.curX.length : 0;
        const origN = s && s.origX ? s.origX.length : 0;
        if (curN >= 1500 || (origN >= 20 && curN >= origN * 5 && curN >= 800)) {
          bloated.push({ idx, name: s.name, curN, origN });
        }
      });
      if (bloated.length === 0) {
        banner.style.display = 'none';
        AppState.bloatAlertDismissed = false;
        return;
      }
      if (AppState.bloatAlertDismissed) {
        banner.style.display = 'none';
        return;
      }
      bloated.sort((a, b) => b.curN - a.curN);
      const top = bloated[0];
      txtEl.textContent = `点数暴增提醒：当前有 ${bloated.length} 条曲线点数异常偏高（最高「${top.name}」达 ${top.curN} 点，原 ${top.origN} 点），可能导致界面卡顿。`;
      banner.style.display = 'flex';
    }

    function decimateSeriesByIndices(indices, targetPts = 360) {
      const valid = indices.filter(i => AppState.series[i] && AppState.series[i].curX && AppState.series[i].curX.length > targetPts);
      if (valid.length === 0) { setStatus('所选曲线点数已较精简，无需抽稀。'); return; }
      pushHistoryBatch(`保峰抽稀减负 (${valid.length} 条曲线)`, valid);
      let beforeMax = 0, afterMax = 0;
      for (const i of valid) {
        const s = AppState.series[i];
        beforeMax = Math.max(beforeMax, s.curX.length);
        const res = decimateCurvePeakPreserving(s.curX, s.curY, targetPts);
        s.curX = res.curX; s.curY = res.curY;
        afterMax = Math.max(afterMax, s.curX.length);
      }
      AppState.bloatAlertDismissed = false;
      refreshAll();
      setStatus(`已完成 ${valid.length} 条曲线保峰抽稀减负（最高 ${beforeMax} 点 → ${afterMax} 点，峰顶零衰减，支持 Ctrl+Z 撤销）。`);
    }

    function refreshAll() {
      syncStatsWithCurves();
      saveCurrentDatasetState();
      updateActionButtons();
      renderDatasetTabs();
      renderSeriesList();
      renderSigmaPanelAndLibrary();
      renderSavedLodLibrary();
      renderErrBarLiveCard();
      if (window.renderSimSourceList) window.renderSimSourceList();
      recomputeLodFit();
      renderPlotGroupFilterBar();
      checkPointBloatAlert();
      renderPlot();
      renderDataTable();
    }

    function setWorkGroup(group) {
      AppState.workGroup = group;
      dom.tabEditGroup.className = 'workmode-tab' + (group === 'edit' ? ' active-edit' : '');
      dom.tabStatGroup.className = 'workmode-tab' + (group === 'stat' ? ' active-stat' : '');
      dom.tabCalcGroup.className = 'workmode-tab' + (group === 'calc' ? ' active-calc' : '');
      dom.editModesGrid.style.display = group === 'edit' ? '' : 'none';
      dom.statModesGrid.style.display = group === 'stat' ? '' : 'none';
      dom.calcModesGrid.style.display = group === 'calc' ? '' : 'none';
      dom.panelWorkMode.classList.toggle('stat-theme', group === 'stat');
      dom.panelWorkMode.classList.toggle('calc-theme', group === 'calc');

      if (group === 'stat') setMode(AppState.mode.startsWith('stat_') ? AppState.mode : 'stat_box');
      else if (group === 'calc') setMode(AppState.mode.startsWith('calc_') ? AppState.mode : 'calc_sigma');
      else { AppState.editingStatUid = null; setMode((AppState.mode.startsWith('stat_') || AppState.mode.startsWith('calc_')) ? 'erase' : AppState.mode); }
    }

    let _prevModeBeforePan = 'erase';
    function zoomViewByCenter(factor) {
      if (getRowCount() === 0 || !isCurveCanvasActive()) return;
      const v = AppState.view;
      const cx = (v.xMin + v.xMax) / 2, cy = (v.yMin + v.yMax) / 2;
      AppState.view = {
        xMin: cx - (cx - v.xMin) * factor,
        xMax: cx + (v.xMax - cx) * factor,
        yMin: cy - (cy - v.yMin) * factor,
        yMax: cy + (v.yMax - cy) * factor
      };
      hideCoordTooltip();
      renderPlot();
    }
    const PEAK_SUB_MODES = ['peak_reshape', 'peak_tilt', 'peak_sym', 'brush', 'erase', 'peakshift'];
    const ADJUST_SUB_MODES = ['move', 'smooth', 'point', 'merge'];
    /** 全局实时参数联动引擎（v5.9.0）：调整参数时基于最近一次操作的原始快照无损重算，图形与数据表实时同步，不污染撤销栈 */
    function reapplyLastLiveOp(expectedType, isDragging = false) {
      const op = AppState.lastLiveOp;
      if (!op || op.type !== expectedType || op.datasetId !== AppState.activeDatasetId) return false;
      if (!Array.isArray(op.snapshots) || op.snapshots.length === 0) return false;

      if (expectedType === 'peak_reshape') {
        const baseY = Number.isFinite(AppState.globalBrushBaseY) ? AppState.globalBrushBaseY : op.commonBaseY;
        const densify = isDragging ? 1 : AppState.globalBrushDensify;
        op.snapshots.forEach((snap, j) => {
          const ser = AppState.series[snap.seriesIdx]; if (!ser) return;
          const res = computeGlobalPeakSculpt(snap.baseX, snap.baseY, snap.idxStart, snap.idxEnd, baseY, AppState.globalBrushSteep, AppState.globalBrushOuter, densify, {
            peakX: AppState.globalBrushPeakX, slotIndex: j, slotCount: op.snapshots.length, refSpan: op.refSpan, seed: snap.seriesIdx * 1.73 + 0.41
          });
          ser.curX = res.curX; ser.curY = res.curY;
          if (res.added > 0) remapStatsAfterDensify(snap.seriesIdx);
        });
      } else if (expectedType === 'peak_tilt') {
        const shear = Math.max(-0.80, Math.min(0.80, (Number(dom.rngPeakTiltPos.value) || 0) / 100));
        const densify = isDragging ? 1 : AppState.peakTiltDensify;
        for (const snap of op.snapshots) {
          const ser = AppState.series[snap.seriesIdx]; if (!ser) return false;
          const res = computeLocalPeakShear(snap.baseX, snap.baseY, snap.idxStart, snap.idxEnd, shear, densify);
          ser.curX = res.curX; ser.curY = res.curY;
          if (res.added > 0) remapStatsAfterDensify(snap.seriesIdx);
        }
      } else if (expectedType === 'peak_sym') {
        const fwhmBase = Number(AppState.peakSymFwhm) || 100;
        const skewBase = Number(AppState.peakSymSkew) || 0;
        const rippleBase = Number(AppState.peakSymRipple) || 0;
        const baseSeed = Number(AppState.peakSymSeed) || 1;
        const useGrad = Boolean(AppState.peakSymGrad) && op.snapshots.length > 1;
        const total = op.snapshots.length;
        op.snapshots.forEach((snap, j) => {
          const ser = AppState.series[snap.seriesIdx]; if (!ser) return;
          // 开启多曲线梯度微差时，按顺序叠加 ±6% 峰宽与 ±4% 拖尾自然微差；每条曲线使用独立微起伏种子
          const gradFrac = useGrad ? ((j / Math.max(1, total - 1)) - 0.5) * 2 : 0;
          const fwhmEff = Math.max(55, Math.min(170, fwhmBase + gradFrac * 6));
          const skewEff = Math.max(-55, Math.min(55, skewBase + gradFrac * 4));
          ser.curX = new Float64Array(snap.baseX);
          ser.curY = computePeakSymmetryWarp(snap.baseX, snap.baseY, snap.idxStart, snap.idxEnd, fwhmEff, skewEff, rippleBase, baseSeed + snap.seriesIdx * 17.3);
        });
      } else if (expectedType === 'erase') {
        const snap = op.snapshots[0], ser = AppState.series[snap.seriesIdx]; if (!ser) return false;
        const prev = computePeakErase(snap.baseX, snap.baseY, snap.idxStart, snap.idxEnd, AppState.interpMethod, AppState.anchorSpan, AppState.keepNoise);
        ser.curX = new Float64Array(snap.baseX);
        ser.curY = new Float64Array(snap.baseY);
        for (let k = 0; k < prev.length; k++) ser.curY[snap.idxStart + k] = prev[k];
      } else if (expectedType === 'smooth') {
        const densify = isDragging ? 1 : AppState.smoothDensify;
        for (const snap of op.snapshots) {
          const ser = AppState.series[snap.seriesIdx]; if (!ser) continue;
          const res = computeSeamlessBoxSmooth(snap.baseX, snap.baseY, snap.idxStart, snap.idxEnd, AppState.smoothMethod, AppState.smoothWindow, AppState.smoothIter, densify);
          if (!res) continue;
          ser.curX = res.curX; ser.curY = res.curY;
          if (res.added > 0) remapStatsAfterDensify(snap.seriesIdx);
        }
      } else if (expectedType === 'bl_region') {
        const densify = isDragging ? 1 : AppState.blRegionDensify;
        for (const snap of op.snapshots) {
          const ser = AppState.series[snap.seriesIdx]; if (!ser) continue;
          const res = computeBoxBaselineLeveling(snap.baseX, snap.baseY, snap.idxStart, snap.idxEnd, AppState.blRegionRipple, AppState.blRegionFeather, densify);
          ser.curX = res.curX; ser.curY = res.curY;
          if (res.added > 0) remapStatsAfterDensify(snap.seriesIdx);
        }
      } else if (expectedType === 'move_compress') {
        const snap = op.snapshots[0], ser = AppState.series[snap.seriesIdx]; if (!ser) return false;
        const densify = isDragging ? 1 : AppState.blRegionDensify;
        const refBaseY = Number.isFinite(AppState.moveTargetY) ? AppState.moveTargetY : op.refBaseY;
        const res = computeLocalYCompress(snap.baseX, snap.baseY, snap.idxStart, snap.idxEnd, (AppState.moveCompressScale || 0) / 100, AppState.blRegionFeather, refBaseY, densify);
        ser.curX = res.curX; ser.curY = res.curY;
        if (res.added > 0) remapStatsAfterDensify(snap.seriesIdx);
      } else {
        return false;
      }

      if (isDragging && getRowCount() > 2500) renderPlot();
      else refreshAll();
      return true;
    }

    function setMode(mode) {
      if (mode === 'peak_tools') mode = PEAK_SUB_MODES.includes(AppState.peakSubMode) ? AppState.peakSubMode : 'peak_reshape';
      if (mode === 'adjust_tools') mode = ADJUST_SUB_MODES.includes(AppState.adjustSubMode) ? AppState.adjustSubMode : 'move';
      if (PEAK_SUB_MODES.includes(mode)) AppState.peakSubMode = mode;
      if (ADJUST_SUB_MODES.includes(mode)) AppState.adjustSubMode = mode;
      if (mode !== 'pan') _prevModeBeforePan = mode;
      AppState.mode = mode;
      const isStat = mode.startsWith('stat_'), isCalc = mode.startsWith('calc_');
      const isPeakTool = PEAK_SUB_MODES.includes(mode);
      const isAdjustTool = ADJUST_SUB_MODES.includes(mode);
      dom.modeBtns.forEach(b => {
        b.classList.remove('btn-active', 'btn-stat-active', 'btn-calc-active');
        const hit = b.dataset.mode === mode || (isPeakTool && b.dataset.mode === 'peak_tools') || (isAdjustTool && b.dataset.mode === 'adjust_tools');
        if (hit) b.classList.add(isCalc ? 'btn-calc-active' : (isStat ? 'btn-stat-active' : 'btn-active'));
      });
      dom.peakSubBtns.forEach(b => b.classList.toggle('active', b.dataset.peakSub === mode));
      dom.adjustSubBtns.forEach(b => b.classList.toggle('active', b.dataset.adjustSub === mode));
      if (dom.btnQuickPan) dom.btnQuickPan.classList.toggle('active', mode === 'pan');
      dom.modeHint.textContent = MODE_HINTS[mode] || '';
      dom.panelPeakToolsNav.style.display = isPeakTool ? '' : 'none';
      dom.panelAdjustToolsNav.style.display = isAdjustTool ? '' : 'none';
      dom.panelPeakReshapeOpts.style.display = mode === 'peak_reshape' ? '' : 'none';
      dom.panelPeakTiltOpts.style.display = mode === 'peak_tilt' ? '' : 'none';
      dom.panelPeakSymOpts.style.display = mode === 'peak_sym' ? '' : 'none';
      dom.panelEraseOpts.style.display = mode === 'erase' ? '' : 'none';
      dom.panelSmoothOpts.style.display = mode === 'smooth' ? '' : 'none';
      dom.panelPeakShiftOpts.style.display = mode === 'peakshift' ? '' : 'none';
      dom.panelMoveOpts.style.display = mode === 'move' ? '' : 'none';
      if (dom.panelMergeOpts) dom.panelMergeOpts.style.display = mode === 'merge' ? '' : 'none';
      dom.panelBrushOpts.style.display = mode === 'brush' ? '' : 'none';
      dom.panelBaselineOpts.style.display = mode === 'baseline' ? '' : 'none';
      dom.panelStatOpts.style.display = (mode === 'stat_box' || mode === 'stat_pick') ? '' : 'none';
      dom.panelStatSimOpts.style.display = mode === 'stat_sim' ? '' : 'none';
      dom.panelCalcSigma.style.display = mode === 'calc_sigma' ? '' : 'none';
      dom.panelCalcLod.style.display = mode === 'calc_lod' ? '' : 'none';
      dom.panelCalcErrBar.style.display = mode === 'calc_errbar' ? '' : 'none';
      if (mode === 'peak_tilt') updatePeakTiltControls();
      if (mode === 'peak_sym') updatePeakSymControls();
      if (mode === 'merge') { renderMergePanel(); renderPlot(); }

      if (mode === 'baseline') {
        if (Number.isNaN(AppState.blTargetY)) autoFillBaselineMeanY();
        renderBlZoneList();
      } else if (mode === 'stat_sim') {
        if (window.renderSimSourceList) window.renderSimSourceList();
        renderSimZoneList();
      }

      if (mode === 'calc_sigma') switchRightTab('sigma');
      else if (mode === 'calc_lod') { switchRightTab('lod', AppState.plotView !== 'split'); recomputeLodFit(); renderPlot(); }
      else if (mode === 'calc_errbar') { switchRightTab('errbar'); renderErrBarLiveCard(); }
      else if (AppState.plotView !== 'split') setPlotView('curve', false);
    }

    function openExportModal(format) {
      AppState.pendingExportFormat = format;
      const names = { xlsx: 'Excel (.xlsx)', csv: 'CSV (.csv)', txt: 'TXT (.txt)' };
      dom.exportModalTitle.textContent = `导出为 ${names[format]} — 选择数据范围`;
      const multiDs = format === 'xlsx' && AppState.datasets.length > 1;
      dom.rowExpAllDatasets.style.display = multiDs ? '' : 'none';
      dom.lblExpAllDatasets.textContent = `导出全部 ${AppState.datasets.length} 个数据集（每个数据集独立工作表）`;
      dom.rowExpStats.style.display = AppState.peakStats.length > 0 ? '' : 'none';
      dom.lblExpStats.textContent = `包含峰统计表（${AppState.peakStats.length} 条）`;
      dom.rowExpSigma.style.display = (AppState.sigmaPoints.length > 0 || AppState.savedSigmas.length > 0) ? '' : 'none';
      dom.lblExpSigma.textContent = `包含 σ 计算表与保存库（${AppState.sigmaPoints.length} 点 / ${AppState.savedSigmas.length} 已存）`;
      dom.rowExpLod.style.display = AppState.lodRows.length > 0 ? '' : 'none';
      dom.lblExpLod.textContent = `包含 LOD 校准拟合表与结果（${AppState.lodRows.length} 行）`;
      dom.rowExpErrBar.style.display = AppState.errBarRows.length > 0 ? '' : 'none';
      dom.lblExpErrBar.textContent = `包含误差棒汇总表（${AppState.errBarRows.length} 组条件 · Origin 格式）`;
      dom.exportModal.classList.add('open');
    }

    function loadDemoData() {
      const lines = [
        'RhB+Pb\t\t\t\t\t',
        '1uM\t\t3uM\t\t5uM\t',
        'E-average(V)\tDeltaI(A)\tE-average(V)\tDeltaI(A)\tE-average(V)\tDeltaI(A)'
      ];
      const n = 220;
      for (let i = 0; i < n; i++) {
        const x = -1.0 + (i / (n - 1)) * 2.2;
        const base = 5.5e-6 + 1.2e-6 * Math.exp(-(((x + 0.8) / 0.45) ** 2));
        const p1 = 1.2e-5 * Math.exp(-0.5 * ((x - 0.14) / 0.085) ** 2);
        const p2 = 2.6e-5 * Math.exp(-0.5 * ((x - 0.14) / 0.085) ** 2);
        const p3 = 4.0e-5 * Math.exp(-0.5 * ((x - 0.14) / 0.085) ** 2);
        const spike1 = 1.1e-5 * Math.exp(-0.5 * ((x + 0.42) / 0.011) ** 2);
        const jitter = (x > -0.25 && x < 0.0) ? Math.sin(i * 2.3) * 1.4e-6 : 0;
        const y1 = base + p1 + spike1 + jitter + Math.sin(i * 17) * 1.5e-7;
        const y2 = base + p2 + Math.cos(i * 13) * 1.2e-7;
        const y3 = base + p3 + Math.sin(i * 23) * 1.2e-7;
        const fmtSci = v => { const [m, e] = v.toExponential(5).split('e'); const en = Number(e); return `${m}E${en < 0 ? '-' : '+'}${String(Math.abs(en)).padStart(2, '0')}`; };
        lines.push(`${x.toFixed(5)}\t${fmtSci(y1)}\t${(x + 0.0002).toFixed(5)}\t${fmtSci(y2)}\t${(x - 0.0002).toFixed(5)}\t${fmtSci(y3)}`);
      }
      parseDelimitedText(lines.join('\n'), '示例_1-3-5uM多组SWV.tsv');
    }

    function closeAllPopups() { dom.ddImport.classList.remove('open'); dom.ddSave.classList.remove('open'); dom.ddExport.classList.remove('open'); dom.ddAccount.classList.remove('open'); dom.colCtxMenu.classList.remove('open'); if (dom.dsCtxMenu) dom.dsCtxMenu.classList.remove('open'); if (dom.seriesCtxMenu) dom.seriesCtxMenu.classList.remove('open'); }

    /* 提升至顶层作用域的基线调平与重点微扰区核心函数 (v6.16.0 O-1 消除跨作用域 ReferenceError 风险) */
    const SIM_EP_PALETTE = ['#7c3aed', '#0369a1', '#047857', '#b45309', '#be123c', '#0d9488', '#4338ca'];

    function autoFillBaselineMeanY() {
      const s = getActiveSeries(); if (!s || s.curY.length === 0) return;
      let sum = 0, cnt = 0;
      for (let i = 0; i < s.curY.length; i++) {
        const xv = s.curX[i], yv = s.curY[i];
        if (Number.isNaN(xv) || Number.isNaN(yv)) continue;
        let excl = false;
        for (const z of AppState.blZones) if (xv >= z.xMin && xv <= z.xMax) { excl = true; break; }
        if (!excl) { sum += yv; cnt++; }
      }
      if (cnt > 0) {
        AppState.blTargetY = sum / cnt;
        if (dom.numBlTargetY) dom.numBlTargetY.value = Number(AppState.blTargetY.toPrecision(6));
      }
    }

    function renderBlZoneList() {
      if (!dom.blZoneList) return;
      dom.blZoneList.innerHTML = '';
      if (AppState.blZones.length === 0) {
        dom.blZoneList.innerHTML = '<div style="font-size:11px;color:#94a3b8;padding:4px 2px;">未框选保护区（将对整条曲线调平）</div>';
        return;
      }
      AppState.blZones.forEach((z, idx) => {
        const row = document.createElement('div');
        row.style.cssText = 'display:flex;align-items:center;justify-content:space-between;font-size:11px;background:#fffbeb;border:1px solid #fde68a;border-radius:5px;padding:3px 6px;color:#92400e;';
        row.innerHTML = `<span>保护区${idx + 1}: [${formatTick(z.xMin)}, ${formatTick(z.xMax)}]</span><button class="btn btn-xs btn-danger" data-del-blz="${z.uid}">删</button>`;
        row.querySelector('[data-del-blz]').addEventListener('click', () => {
          AppState.blZones = AppState.blZones.filter(x => x.uid !== z.uid);
          renderBlZoneList(); renderPlot();
        });
        dom.blZoneList.appendChild(row);
      });
    }

    function hitTestSimZone(pxX, pr) {
      const zones = Array.isArray(AppState.simZones) ? AppState.simZones : [];
      const edgeTol = 6;
      for (let i = zones.length - 1; i >= 0; i--) {
        const z = zones[i];
        const pxL = dataToPx(z.xMin, 0, pr).x, pxR = dataToPx(z.xMax, 0, pr).x;
        const l = Math.min(pxL, pxR), r = Math.max(pxL, pxR);
        const distL = Math.abs(pxX - l), distR = Math.abs(pxX - r);
        if (distL <= edgeTol || distR <= edgeTol) {
          return { zone: z, part: distL <= distR ? 'left' : 'right' };
        }
      }
      for (let i = zones.length - 1; i >= 0; i--) {
        const z = zones[i];
        const pxL = dataToPx(z.xMin, 0, pr).x, pxR = dataToPx(z.xMax, 0, pr).x;
        const l = Math.min(pxL, pxR), r = Math.max(pxL, pxR);
        if (pxX >= l && pxX <= r) return { zone: z, part: 'body' };
      }
      return null;
    }

    function getSimCurveXBounds() {
      let minX = Infinity, maxX = -Infinity;
      for (const s of (AppState.series || [])) {
        if (!s || !s.curX || s.curX.length === 0) continue;
        for (let i = 0; i < s.curX.length; i++) {
          const v = s.curX[i];
          if (Number.isFinite(v)) { if (v < minX) minX = v; if (v > maxX) maxX = v; }
        }
      }
      return (minX < maxX) ? { minX, maxX } : null;
    }

    function renderSimAutoTargetChips() {
      if (!dom.simAutoTargetChips) return;
      const eps = Array.isArray(AppState.sigmaTargetEps) ? AppState.sigmaTargetEps : [];
      const selSet = new Set(Array.isArray(AppState.simAutoTargetLabels) ? AppState.simAutoTargetLabels : []);
      dom.simAutoTargetChips.innerHTML = '';
      if (eps.length === 0) {
        dom.simAutoTargetChips.innerHTML = '<span style="font-size:10.5px;color:#94a3b8;">暂无目标电位（可在「计算 σ → 多目标电位批量」中添加）</span>';
        return;
      }
      eps.forEach((item, idx) => {
        const lbl = String(item.label || `目标${idx + 1}`).trim();
        const ep = Number(item.ep);
        const active = selSet.has(lbl);
        const col = SIM_EP_PALETTE[idx % SIM_EP_PALETTE.length];
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'btn btn-xs';
        btn.style.cssText = active
          ? `padding:2px 6px;font-size:10.5px;border-color:${col};background:${col};color:#fff;font-weight:600;`
          : `padding:2px 6px;font-size:10.5px;border-color:#cbd5e1;background:#fff;color:#334155;`;
        btn.title = `${lbl} (${Number.isFinite(ep) ? (ep >= 0 ? '+' : '') + ep + 'V' : '--'})：点击${active ? '取消' : '自动生成'}重点微扰区`;
        btn.textContent = `${active ? '✓ ' : ''}${lbl}`;
        btn.addEventListener('click', () => {
          const next = new Set(Array.isArray(AppState.simAutoTargetLabels) ? AppState.simAutoTargetLabels : []);
          if (next.has(lbl)) next.delete(lbl); else next.add(lbl);
          AppState.simAutoTargetLabels = Array.from(next);
          syncAutoTargetSimZones(true);
          saveUserPreferences(true);
        });
        dom.simAutoTargetChips.appendChild(btn);
      });
    }

    function syncAutoTargetSimZones(announce = false) {
      const halfW = Math.max(0.002, Math.min(0.5, Number(AppState.simAutoEpHalfWidth) || 0.02));
      const eps = Array.isArray(AppState.sigmaTargetEps) ? AppState.sigmaTargetEps : [];
      const selSet = new Set(Array.isArray(AppState.simAutoTargetLabels) ? AppState.simAutoTargetLabels : []);
      const manualZones = (AppState.simZones || []).filter(z => !z.autoTarget);
      const bounds = getSimCurveXBounds();
      const picked = [];
      let skippedOut = 0;
      eps.forEach((item, idx) => {
        const lbl = String(item.label || `目标${idx + 1}`).trim();
        const ep = Number(item.ep);
        if (!selSet.has(lbl) || !Number.isFinite(ep)) return;
        if (bounds && (ep + halfW < bounds.minX || ep - halfW > bounds.maxX)) {
          skippedOut++;
          return;
        }
        picked.push({
          label: lbl,
          ep,
          color: SIM_EP_PALETTE[idx % SIM_EP_PALETTE.length],
          xMin: ep - halfW,
          xMax: ep + halfW
        });
      });
      picked.sort((a, b) => a.ep - b.ep);
      for (let i = 0; i < picked.length - 1; i++) {
        const cur = picked[i], nxt = picked[i + 1];
        if (cur.xMax > nxt.xMin) {
          const mid = (cur.ep + nxt.ep) / 2;
          const gap = Math.min(0.0005, Math.abs(nxt.ep - cur.ep) * 0.02);
          cur.xMax = Math.max(cur.ep, mid - gap);
          nxt.xMin = Math.min(nxt.ep, mid + gap);
        }
      }
      const autoZones = [];
      const overrides = (AppState.simZoneOverrides && typeof AppState.simZoneOverrides === 'object') ? AppState.simZoneOverrides : {};
      for (const p of picked) {
        const ov = overrides[p.label];
        let xMin = (ov && Number.isFinite(Number(ov.xMin))) ? Number(ov.xMin) : p.xMin;
        let xMax = (ov && Number.isFinite(Number(ov.xMax))) ? Number(ov.xMax) : p.xMax;
        if (xMin > xMax) { const tmp = xMin; xMin = xMax; xMax = tmp; }
        if (bounds) {
          xMin = Math.max(bounds.minX, xMin);
          xMax = Math.min(bounds.maxX, xMax);
        }
        if (xMax > xMin) {
          autoZones.push({
            uid: AppState.simZoneUidCounter++,
            xMin, xMax,
            autoTarget: true,
            label: p.label,
            ep: p.ep,
            color: p.color
          });
        }
      }
      AppState.simZones = [...autoZones, ...manualZones];
      renderSimAutoTargetChips();
      renderSimZoneList();
      renderPlot();
      if (announce) {
        const skipTip = skippedOut > 0 ? `（已跳过 ${skippedOut} 个超出当前曲线电位范围的目标）` : '';
        setStatus(autoZones.length > 0
          ? `已按目标电位自动生成 ${autoZones.length} 个重点微扰区（半宽 ±${halfW} V）${skipTip}。`
          : `已更新目标微扰区（当前无自动微扰区）${skipTip}。`);
      }
    }

    function renderSimZoneList() {
      if (!dom.simZoneList) return;
      dom.simZoneList.innerHTML = '';
      if (AppState.simZones.length === 0) {
        dom.simZoneList.innerHTML = '<div style="font-size:11px;color:#94a3b8;padding:4px 2px;">未选微扰区（可点击上方目标标签一键生成，或在图上手动拖选）</div>';
        return;
      }
      AppState.simZones.forEach((z, idx) => {
        const row = document.createElement('div');
        const title = z.label ? `${escapeHtml(z.label)}` : `微扰区${idx + 1}`;
        const col = z.autoTarget ? (z.color || '#0d9488') : '#0f766e';
        row.style.cssText = 'display:flex;align-items:center;gap:4px;font-size:11px;background:#f0fdfa;border:1px solid #99f6e4;border-radius:5px;padding:3px 5px;color:#115e59;';
        row.innerHTML = `<span style="font-weight:700;color:${col};min-width:34px;max-width:48px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;" title="${title}（支持改数字或直接在图上推拉边界/整体拖动）">${title}</span>`
          + `<input type="number" step="0.005" data-simz-min="${z.uid}" value="${Number(z.xMin.toFixed(4))}" style="width:54px;padding:1px 3px;font-size:11px;border:1px solid #cbd5e1;border-radius:3px;text-align:right;background:#fff;" title="左边界电位 (V)" />`
          + `<span style="color:#64748b;">~</span>`
          + `<input type="number" step="0.005" data-simz-max="${z.uid}" value="${Number(z.xMax.toFixed(4))}" style="width:54px;padding:1px 3px;font-size:11px;border:1px solid #cbd5e1;border-radius:3px;text-align:right;background:#fff;" title="右边界电位 (V)" />`
          + `<button type="button" class="btn btn-xs btn-danger" data-del-simz="${z.uid}" style="margin-left:auto;padding:1px 5px;">删</button>`;
        const inpMin = row.querySelector('[data-simz-min]');
        const inpMax = row.querySelector('[data-simz-max]');
        const commitRange = () => {
          const vMin = Number(inpMin.value), vMax = Number(inpMax.value);
          if (!Number.isFinite(vMin) || !Number.isFinite(vMax)) return;
          z.xMin = Math.min(vMin, vMax);
          z.xMax = Math.max(vMin, vMax);
          if (z.xMax - z.xMin < 1e-4) z.xMax = z.xMin + 0.002;
          inpMin.value = Number(z.xMin.toFixed(4));
          inpMax.value = Number(z.xMax.toFixed(4));
          if (z.autoTarget && z.label) {
            if (!AppState.simZoneOverrides || typeof AppState.simZoneOverrides !== 'object') AppState.simZoneOverrides = {};
            AppState.simZoneOverrides[z.label] = { xMin: z.xMin, xMax: z.xMax };
            saveUserPreferences(true);
          }
          renderPlot();
        };
        inpMin.addEventListener('change', commitRange);
        inpMax.addEventListener('change', commitRange);
        row.addEventListener('mouseenter', () => { AppState.hoverSimZoneUid = z.uid; renderPlot(); });
        row.addEventListener('mouseleave', () => { if (AppState.hoverSimZoneUid === z.uid) { AppState.hoverSimZoneUid = null; renderPlot(); } });
        row.querySelector('[data-del-simz]').addEventListener('click', () => {
          if (z.autoTarget && z.label) {
            AppState.simAutoTargetLabels = (AppState.simAutoTargetLabels || []).filter(l => l !== z.label);
            if (AppState.simZoneOverrides) delete AppState.simZoneOverrides[z.label];
            renderSimAutoTargetChips();
            saveUserPreferences(true);
          }
          AppState.simZones = AppState.simZones.filter(x => x.uid !== z.uid);
          renderSimZoneList(); renderPlot();
        });
        dom.simZoneList.appendChild(row);
      });
    }

    function bindEvents() {
      document.querySelectorAll('[data-dd]').forEach(btn => {
        btn.addEventListener('click', e => {
          e.stopPropagation();
          const target = document.getElementById(btn.dataset.dd), wasOpen = target.classList.contains('open');
          closeAllPopups(); if (!wasOpen) target.classList.add('open');
        });
      });
      window.addEventListener('click', () => closeAllPopups());

      dom.miImportFile.addEventListener('click', () => dom.fileInput.click());
      dom.btnNewDataset.addEventListener('click', () => {
        const ds = createAndSwitchDataset(`数据集${AppState.datasets.length + 1}`, true);
        refreshAll();
        setStatus(`已新建空白数据集「${ds.name}」，请导入或粘贴数据。`);
      });
      if (dom.btnPasteDataset) dom.btnPasteDataset.addEventListener('click', () => { pasteDatasetAfter(AppState.activeDatasetId); });
      if (dom.ctxDsRename) dom.ctxDsRename.addEventListener('click', () => {
        const id = AppState.ctxTargetDatasetId; closeAllPopups();
        const ds = AppState.datasets.find(d => d.id === id);
        const tabEl = dom.datasetTabs ? dom.datasetTabs.querySelector(`.ds-tab[data-ds-id="${id}"]`) : null;
        if (ds && tabEl) startInlineRenameDataset(ds, tabEl);
      });
      if (dom.ctxDsDuplicate) dom.ctxDsDuplicate.addEventListener('click', () => {
        const id = AppState.ctxTargetDatasetId; closeAllPopups();
        if (id) duplicateDataset(id);
      });
      if (dom.ctxDsCopy) dom.ctxDsCopy.addEventListener('click', () => {
        const id = AppState.ctxTargetDatasetId; closeAllPopups();
        if (id) copyDatasetToClipboard(id);
      });
      if (dom.ctxDsPaste) dom.ctxDsPaste.addEventListener('click', () => {
        const id = AppState.ctxTargetDatasetId; closeAllPopups();
        pasteDatasetAfter(id);
      });
      if (dom.ctxDsToggleRef) dom.ctxDsToggleRef.addEventListener('click', () => {
        const id = AppState.ctxTargetDatasetId; closeAllPopups();
        const ds = AppState.datasets.find(d => d.id === id);
        if (!ds) return;
        ds.meta = ds.meta ? { ...ds.meta } : {};
        const nextRef = !isDatasetReference(ds);
        ds.meta.isCopiedRef = nextRef;
        ds.meta.isReference = nextRef;
        if (!nextRef) delete ds.meta.copiedFrom;
        renderDatasetTabs();
        setStatus(nextRef
          ? `已将「${ds.name}」设为参照子项目（工作流 Stage 2/3/4 将默认跳过）。`
          : `已取消「${ds.name}」的参照标记（将正常纳入工作流 Excel / .dat / Origin 处理）。`);
      });
      if (dom.ctxDsDelete) dom.ctxDsDelete.addEventListener('click', () => {
        const id = AppState.ctxTargetDatasetId; closeAllPopups();
        if (id) deleteDataset(id);
      });
      dom.miOpenPaste.addEventListener('click', () => {
        AppState.pasteTarget = 'main';
        dom.pasteModalTitle.textContent = '粘贴曲线数据（支持 Excel / Origin 多行表头与多组 XY 列）';
        dom.pasteModalHint.textContent = '默认新建数据集标签页（不覆盖旧数据）；若需覆盖当前表请勾选下方选项。';
        dom.rowPasteOverwrite.style.display = '';
        dom.chkPasteOverwrite.checked = getRowCount() === 0;
        dom.pasteTextarea.value = ''; dom.pasteModal.classList.add('open'); dom.pasteTextarea.focus();
      });
      dom.miLoadDemo.addEventListener('click', () => {
        if (getRowCount() > 0) createAndSwitchDataset('示例_SWV', true);
        loadDemoData();
      });

      const importTextAsDataset = (text, fileName, overwrite) => {
        if (!overwrite && getRowCount() > 0) {
          createAndSwitchDataset(fileName.replace(/\.[^.]+$/, ''), true);
        }
        return parseDelimitedText(text, fileName);
      };

      dom.fileInput.addEventListener('change', e => {
        const file = e.target.files[0]; if (!file) return;
        readFileSmartText(file, text => importTextAsDataset(text, file.name, getRowCount() === 0));
        dom.fileInput.value = '';
      });
      dom.miOpenProject.addEventListener('click', openProjectFileDialog);
      dom.miSaveProject.addEventListener('click', () => saveProjectFile(false));
      dom.miSaveProjectAs.addEventListener('click', () => saveProjectFile(true));
      document.querySelectorAll('[data-autosave]').forEach(btn => {
        btn.addEventListener('click', () => setAutoSaveInterval(Number(btn.dataset.autosave)));
      });
      dom.miRestoreDraft.addEventListener('click', async () => {
        const raw = await loadLocalAutoDraft();
        if (!raw) { alert('本地暂无可恢复的自动草稿。'); return; }
        try { restoreProjectFromObject(JSON.parse(raw), '本地自动草稿'); }
        catch { alert('本地草稿已损坏。'); }
      });
      dom.projectFileInput.addEventListener('change', e => {
        const file = e.target.files[0]; if (!file) return;
        readFileSmartText(file, text => {
          try {
            if (restoreProjectFromObject(JSON.parse(text), file.name)) AppState.projectFileName = file.name;
          } catch { alert('无法解析该工程文件 (.wkdp)。'); }
        });
        dom.projectFileInput.value = '';
      });
      // 跨 .wkdp 导入指定子项目 + 新建独立窗口 + 跨窗口共享剪贴板实时监听 (v6.9.2)
      const openImportDatasetModalFromText = (text, fileName) => {
        try {
          const proj = JSON.parse(text);
          if (!proj || proj.format !== 'WK-DataProc-Project' || !Array.isArray(proj.datasets) || proj.datasets.length === 0) {
            alert('文件无效：请选择包含子项目的 .wkdp 工程文件。'); return;
          }
          AppState.pendingImportDatasets = proj.datasets.map(ds => ({ ...ds, _sourceFile: fileName }));
          if (dom.importDsModalTitle) dom.importDsModalTitle.textContent = `从「${fileName}」导入子项目（共 ${proj.datasets.length} 个）`;
          if (dom.importDsFilterInput) dom.importDsFilterInput.value = '';
          if (dom.importDsCheckList) {
            dom.importDsCheckList.innerHTML = proj.datasets.map((ds, i) => {
              const sCnt = (ds.state && Array.isArray(ds.state.series)) ? ds.state.series.length : 0;
              const dsName = ds.name || `数据集${i + 1}`;
              return `<label class="imp-ds-row" data-ds-name="${escapeHtml(dsName.toLowerCase())}" style="display:flex;align-items:center;justify-content:space-between;padding:6px 8px;background:#fff;border:1px solid var(--border);border-radius:5px;cursor:pointer;font-size:12px;">
                <span style="display:flex;align-items:center;gap:6px;"><input type="checkbox" class="chk-imp-ds" data-imp-idx="${i}" checked /><strong>${escapeHtml(dsName)}</strong></span>
                <span style="font-size:11px;color:#64748b;">${sCnt} 条曲线</span>
              </label>`;
            }).join('');
          }
          if (dom.importDsModal) dom.importDsModal.classList.add('open');
        } catch (err) { alert('解析 .wkdp 文件失败：' + err.message); }
      };
      async function openImportDatasetFromProjectDialog() {
        closeAllPopups();
        if (window.showOpenFilePicker) {
          let handle = null;
          try {
            const picked = await window.showOpenFilePicker({
              types: [{ description: 'WK-DataProc 工程文件 (.wkdp)', accept: { 'application/json': ['.wkdp', '.json'] } }]
            });
            handle = picked && picked[0];
          } catch (err) {
            if (err && err.name === 'AbortError') return;
            if (dom.importDsFileInput) dom.importDsFileInput.click();
            return;
          }
          if (!handle) return;
          try {
            const file = await handle.getFile();
            const text = await file.text();
            openImportDatasetModalFromText(text, file.name);
          } catch (err) {
            alert(`读取 .wkdp 文件失败：${err && err.message ? err.message : err}`);
          }
          return;
        }
        if (dom.importDsFileInput) dom.importDsFileInput.click();
      }
      if (dom.miImportDsFromProject) {
        dom.miImportDsFromProject.addEventListener('click', openImportDatasetFromProjectDialog);
      }
      if (dom.miNewWindow) {
        dom.miNewWindow.addEventListener('click', () => {
          closeAllPopups();
          const url = new URL(window.location.href);
          url.searchParams.set('newwin', String(Date.now()));
          const win = window.open(url.toString(), '_blank', 'width=1380,height=860,resizable=yes,scrollbars=yes');
          if (!win) {
            alert('浏览器拦截了新窗口，请在地址栏允许弹出窗口，或直接再开一个标签页访问本页面。');
          } else {
            setStatus('已打开新的独立窗口，可分别加载不同 .wkdp 工程并右键跨窗口复制/粘贴子项目。');
          }
        });
      }
      if (dom.importDsFileInput) {
        dom.importDsFileInput.addEventListener('change', e => {
          const file = e.target.files[0]; if (!file) return;
          readFileSmartText(file, text => openImportDatasetModalFromText(text, file.name));
          dom.importDsFileInput.value = '';
        });
      }
      if (dom.importDsFilterInput) {
        dom.importDsFilterInput.addEventListener('input', () => {
          const kw = dom.importDsFilterInput.value.trim().toLowerCase();
          if (!dom.importDsCheckList) return;
          dom.importDsCheckList.querySelectorAll('.imp-ds-row').forEach(row => {
            const name = row.dataset.dsName || '';
            row.style.display = (!kw || name.includes(kw)) ? 'flex' : 'none';
          });
        });
      }
      const closeImportDsModal = () => { if (dom.importDsModal) dom.importDsModal.classList.remove('open'); AppState.pendingImportDatasets = []; };
      if (dom.importDsModal) {
        dom.importDsModal.addEventListener('click', e => { if (e.target === dom.importDsModal) closeImportDsModal(); });
      }
      if (dom.btnCloseImportDsModal) dom.btnCloseImportDsModal.addEventListener('click', closeImportDsModal);
      if (dom.btnCancelImportDs) dom.btnCancelImportDs.addEventListener('click', closeImportDsModal);
      if (dom.btnImportDsAll) dom.btnImportDsAll.addEventListener('click', () => {
        if (!dom.importDsCheckList) return;
        dom.importDsCheckList.querySelectorAll('.imp-ds-row').forEach(row => {
          if (row.style.display !== 'none') {
            const c = row.querySelector('.chk-imp-ds'); if (c) c.checked = true;
          }
        });
      });
      if (dom.btnImportDsNone) dom.btnImportDsNone.addEventListener('click', () => {
        if (!dom.importDsCheckList) return;
        dom.importDsCheckList.querySelectorAll('.imp-ds-row').forEach(row => {
          if (row.style.display !== 'none') {
            const c = row.querySelector('.chk-imp-ds'); if (c) c.checked = false;
          }
        });
      });
      if (dom.btnConfirmImportDs) {
        dom.btnConfirmImportDs.addEventListener('click', () => {
          if (!dom.importDsCheckList) return;
          const idxs = Array.from(dom.importDsCheckList.querySelectorAll('.chk-imp-ds:checked')).map(c => Number(c.dataset.impIdx));
          if (idxs.length === 0) { alert('请至少勾选 1 个子项目。'); return; }
          saveCurrentDatasetState();
          const existNames = new Set(AppState.datasets.map(d => d.name));
          let lastAdded = null;
          for (const i of idxs) {
            const rawDs = AppState.pendingImportDatasets[i];
            if (!rawDs) continue;
            let name = String(rawDs.name || `导入数据集${i + 1}`).trim();
            if (existNames.has(name)) name = makeUniqueDatasetName(name);
            existNames.add(name);
            const newMeta = { ...(rawDs.meta || {}), isCopiedRef: true, isReference: true, copiedFrom: rawDs._sourceFile || '外部WKDP' };
            const newDs = { id: `ds_${AppState.datasetUidCounter++}`, name, meta: newMeta, state: deserializeSingleDatasetState(rawDs.state) };
            newDs.state.fileName = name;
            AppState.datasets.push(newDs);
            lastAdded = newDs;
          }
          closeImportDsModal();
          if (lastAdded) {
            applyDatasetState(lastAdded);
            renderDatasetTabs();
            refreshAll();
            setStatus(`已成功从外部 .wkdp 导入 ${idxs.length} 个子项目，当前已切换至「${lastAdded.name}」。`);
          }
        });
      }
      window.addEventListener('storage', e => {
        if (e.key === CROSS_TAB_DS_CLIP_KEY) syncCopiedDatasetFromStorage();
        if (e.key === CROSS_TAB_SERIES_CLIP_KEY) syncCopiedSeriesFromStorage();
      });
      syncCopiedDatasetFromStorage();
      syncCopiedSeriesFromStorage();

      // 左侧曲线复制 / 粘贴 / 删除按钮与右键菜单 (v6.10.1)
      if (dom.btnCopySeries) dom.btnCopySeries.addEventListener('click', () => copySelectedSeriesToClipboard());
      if (dom.btnPasteSeries) dom.btnPasteSeries.addEventListener('click', () => pasteCopiedSeriesToCurrent());
      if (dom.btnDeleteSeries) dom.btnDeleteSeries.addEventListener('click', () => deleteSelectedSeriesPermanently());
      if (dom.btnUndoActiveSeries) dom.btnUndoActiveSeries.addEventListener('click', () => undoActiveSeries());
      if (dom.btnRedoActiveSeries) dom.btnRedoActiveSeries.addEventListener('click', () => redoActiveSeries());
      if (dom.ctxSeriesCopy) dom.ctxSeriesCopy.addEventListener('click', () => { closeAllPopups(); copySelectedSeriesToClipboard(); });
      if (dom.ctxSeriesPaste) dom.ctxSeriesPaste.addEventListener('click', () => { closeAllPopups(); pasteCopiedSeriesToCurrent(); });
      if (dom.ctxSeriesUndo) dom.ctxSeriesUndo.addEventListener('click', () => { const idx = AppState.ctxTargetSeriesIdx; closeAllPopups(); undoActiveSeries(idx >= 0 ? idx : AppState.activeSeriesIdx); });
      if (dom.ctxSeriesRedo) dom.ctxSeriesRedo.addEventListener('click', () => { const idx = AppState.ctxTargetSeriesIdx; closeAllPopups(); redoActiveSeries(idx >= 0 ? idx : AppState.activeSeriesIdx); });
      const ctxSeriesDecimate = document.getElementById('ctxSeriesDecimate');
      if (ctxSeriesDecimate) ctxSeriesDecimate.addEventListener('click', () => { closeAllPopups(); decimateSeriesByIndices(getSelectedSeriesIndices('active'), 360); });
      const btnDecimateBloated = document.getElementById('btnDecimateBloated');
      if (btnDecimateBloated) {
        btnDecimateBloated.addEventListener('click', () => {
          const bloatedIdxs = [];
          (AppState.series || []).forEach((s, i) => {
            const curN = s && s.curX ? s.curX.length : 0;
            const origN = s && s.origX ? s.origX.length : 0;
            if (curN >= 1500 || (origN >= 20 && curN >= origN * 5 && curN >= 800)) bloatedIdxs.push(i);
          });
          decimateSeriesByIndices(bloatedIdxs, 360);
        });
      }
      const btnDismissBloat = document.getElementById('btnDismissBloat');
      if (btnDismissBloat) btnDismissBloat.addEventListener('click', () => { AppState.bloatAlertDismissed = true; checkPointBloatAlert(); });
      if (dom.ctxSeriesRename) {
        dom.ctxSeriesRename.addEventListener('click', () => {
          const idx = AppState.ctxTargetSeriesIdx; closeAllPopups();
          if (idx < 0 || idx >= AppState.series.length) return;
          const rowEl = dom.seriesList && dom.seriesList.children[idx];
          if (rowEl) startInlineRenameSeries(idx, rowEl);
        });
      }
      if (dom.ctxSeriesArchive) dom.ctxSeriesArchive.addEventListener('click', () => { closeAllPopups(); archiveSelectedSeries(); });
      if (dom.ctxSeriesDelete) dom.ctxSeriesDelete.addEventListener('click', () => { closeAllPopups(); deleteSelectedSeriesPermanently(); });

      dom.dropZone.addEventListener('dragover', e => { e.preventDefault(); dom.dropOverlay.classList.add('visible'); });
      dom.dropZone.addEventListener('dragleave', e => { if (!dom.dropZone.contains(e.relatedTarget)) dom.dropOverlay.classList.remove('visible'); });
      dom.dropZone.addEventListener('drop', e => {
        e.preventDefault(); dom.dropOverlay.classList.remove('visible');
        const file = e.dataTransfer.files[0]; if (!file) return;
        if (file.name.toLowerCase().endsWith('.wkdp')) {
          readFileSmartText(file, text => {
            try { if (restoreProjectFromObject(JSON.parse(text), file.name)) AppState.projectFileName = file.name; }
            catch { alert('无法解析该工程文件 (.wkdp)。'); }
          });
          return;
        }
        readFileSmartText(file, text => importTextAsDataset(text, file.name, getRowCount() === 0));
      });

      dom.btnCancelPaste.addEventListener('click', () => dom.pasteModal.classList.remove('open'));
      dom.btnConfirmPaste.addEventListener('click', () => {
        if (AppState.pasteTarget === 'lod') {
          const lines = dom.pasteTextarea.value.replace(/\r\n/g, '\n').replace(/\r/g, '\n').split('\n').map(l => l.trim()).filter(Boolean);
          let added = 0;
          for (const line of lines) {
            const parts = line.split(/\t|,|;|\s+/).filter(Boolean);
            if (parts.length >= 2 && isNumericToken(parts[0]) && isNumericToken(parts[1])) {
              const sdV = (parts.length >= 3 && isNumericToken(parts[2])) ? Math.max(0, Number(parts[2])) : NaN;
              AppState.lodRows.push({ uid: AppState.lodUidCounter++, enabled: true, conc: Number(parts[0]), yVal: Number(parts[1]), yStr: parts[1], sd: sdV, source: '粘贴' });
              added++;
            }
          }
          if (added > 0) { dom.pasteModal.classList.remove('open'); setStatus(`已向 LOD 表粘贴 ${added} 行 (C, Y) 数据。`); refreshAll(); }
          else alert('未解析到有效的两列数值（浓度 C 和 响应值 Y）。');
        } else if (AppState.pasteTarget === 'errbar') {
          const lines = dom.pasteTextarea.value.replace(/\r\n/g, '\n').replace(/\r/g, '\n').split('\n').map(l => l.trim()).filter(Boolean);
          let added = 0;
          for (const line of lines) {
            const parts = line.split(/\t|,|;|\s+/).filter(Boolean);
            if (parts.length < 2) continue;
            const vals = parts.slice(1).map(Number).filter(v => Number.isFinite(v));
            if (vals.length > 0) {
              AppState.errBarRows.push({ uid: AppState.errBarUidCounter++, label: parts[0], values: vals, source: '粘贴' });
              added++;
            }
          }
          if (added > 0) { dom.pasteModal.classList.remove('open'); switchRightTab('errbar'); setStatus(`已粘贴 ${added} 组平行峰值数据并计算 Mean ± SD。`); refreshAll(); }
          else alert('未解析到有效数据（每行格式：条件名 平行1 平行2 平行3...）。');
        } else {
          const overwrite = dom.chkPasteOverwrite.checked || getRowCount() === 0;
          if (importTextAsDataset(dom.pasteTextarea.value, `粘贴数据_${AppState.datasets.length + (overwrite ? 0 : 1)}.csv`, overwrite)) {
            dom.pasteModal.classList.remove('open');
          }
        }
      });

      // 两步导出 + 高清 PNG 导出
      dom.miExportXlsx.addEventListener('click', () => openExportModal('xlsx'));
      dom.miExportCsv.addEventListener('click', () => openExportModal('csv'));
      dom.miExportTxt.addEventListener('click', () => openExportModal('txt'));
      dom.miExportPng.addEventListener('click', exportPlotPng);
      dom.btnCancelExport.addEventListener('click', () => dom.exportModal.classList.remove('open'));
      dom.btnConfirmExport.addEventListener('click', () => {
        const scope = document.querySelector('input[name="exportScope"]:checked').value;
        executeExport(AppState.pendingExportFormat, scope, {
          includeAllDatasets: dom.chkExpAllDatasets.checked,
          includeStats: dom.chkExpStats.checked,
          includeSigma: dom.chkExpSigma.checked,
          includeLod: dom.chkExpLod.checked,
          includeErrBar: dom.chkExpErrBar.checked
        });
        dom.exportModal.classList.remove('open');
      });

      dom.miCopyAllEdited.addEventListener('click', () => {
        const { headerMatrix, strMatrix } = buildExportMatrix('edited');
        copyToClipboard([...headerMatrix.map(r => r.join('\t')), ...strMatrix.map(r => r.join('\t'))].join('\r\n'), '已复制全部修改后数据。');
      });
      dom.miCopyActiveXY.addEventListener('click', () => {
        const s = getActiveSeries(); if (!s) return;
        const lines = [`${s.name}_X\t${s.name}_Y`];
        for (let r = 0; r < s.curX.length; r++) lines.push(`${getFormattedSeriesVal(s, r, 'x')}\t${getFormattedSeriesVal(s, r, 'y')}`);
        copyToClipboard(lines.join('\r\n'), `已复制「${s.name}」修改后 X+Y。`);
      });

      dom.btnUndo.addEventListener('click', undo);
      dom.btnRedo.addEventListener('click', redo);
      dom.btnResetData.addEventListener('click', () => {
        const s = getActiveSeries(); if (!s) return;
        pushHistory(`还原曲线 (${s.name})`); s.curX = new Float64Array(s.origX); s.curY = new Float64Array(s.origY);
        setStatus(`已将「${s.name}」还原为原始 XY。`); refreshAll();
      });
      dom.btnToggleLeft.addEventListener('click', e => {
        e.preventDefault();
        e.stopPropagation();
        closeAllPopups();
        const collapsed = dom.sidebarLeft.classList.toggle('collapsed');
        dom.resizerLeft.style.display = collapsed ? 'none' : '';
        dom.btnToggleLeft.classList.toggle('is-open', !collapsed);
        const fill = dom.btnToggleLeft.querySelector('.sb-pane-fill');
        if (fill) fill.style.display = collapsed ? 'none' : '';
        dom.btnToggleLeft.title = collapsed ? '展开左侧功能区' : '收起左侧功能区';
        renderPlot();
      });
      dom.btnToggleTable.addEventListener('click', e => {
        e.preventDefault();
        e.stopPropagation();
        closeAllPopups();
        const collapsed = dom.sidebarRight.classList.toggle('collapsed');
        dom.resizerRight.style.display = collapsed ? 'none' : '';
        dom.btnToggleTable.classList.toggle('is-open', !collapsed);
        const fill = dom.btnToggleTable.querySelector('.sb-pane-fill');
        if (fill) fill.style.display = collapsed ? 'none' : '';
        dom.btnToggleTable.title = collapsed ? '展开右侧实时数据表' : '收起右侧实时数据表';
        renderPlot();
      });

      dom.selLayoutMode.addEventListener('change', () => { AppState.layoutMode = dom.selLayoutMode.value; rebuildSeriesList(); fitViewToData(); refreshAll(); });
      dom.selXCol.addEventListener('change', () => { AppState.manualXCol = Number(dom.selXCol.value); rebuildSeriesList(); fitViewToData(); refreshAll(); });
      dom.selYCol.addEventListener('change', () => { AppState.manualYCol = Number(dom.selYCol.value); rebuildSeriesList(); fitViewToData(); refreshAll(); });
      dom.btnShowAllSeries.addEventListener('click', () => { AppState.series.forEach(s => { s.visible = true; }); AppState.focusHighlightActive = false; fitViewToData(); refreshAll(); setStatus('已全显所有曲线并恢复全亮显示。'); });
      dom.btnHideAllSeries.addEventListener('click', () => { AppState.series.forEach(s => { s.visible = false; }); refreshAll(); });
      if (dom.btnRestoreAllArchived) {
        dom.btnRestoreAllArchived.addEventListener('click', e => {
          e.preventDefault(); e.stopPropagation();
          if (!Array.isArray(AppState.archivedSeries) || AppState.archivedSeries.length === 0) return;
          const cnt = AppState.archivedSeries.length;
          while (AppState.archivedSeries.length > 0) {
            const s = AppState.archivedSeries.shift();
            s.visible = true;
            AppState.series.push(s);
          }
          setStatus(`已一键恢复全部 ${cnt} 条已折叠曲线。`);
          refreshAll();
        });
      }
      if (dom.btnClearMergeSegs) {
        dom.btnClearMergeSegs.addEventListener('click', () => {
          AppState.mergeSegments = []; AppState.mergeActiveUid = null;
          renderMergePanel(); renderPlot();
          setStatus('已清空衔接合并片段列表。');
        });
      }
      if (dom.btnResetMergeSegOffset) {
        dom.btnResetMergeSegOffset.addEventListener('click', () => {
          const seg = AppState.mergeSegments.find(g => g.uid === AppState.mergeActiveUid);
          if (!seg) return;
          seg.dx = 0; seg.dy = 0;
          renderMergePanel(); renderPlot();
          setStatus(`已重置「${seg.seriesName}」片段偏移。`);
        });
      }
      if (dom.mergeYModeBtns) {
        dom.mergeYModeBtns.forEach(btn => btn.addEventListener('click', () => {
          const seg = AppState.mergeSegments.find(g => g.uid === AppState.mergeActiveUid);
          if (!seg) return;
          seg.yMode = btn.dataset.mergeYmode;
          renderMergePanel(); renderPlot();
        }));
      }
      if (dom.numMergeSegDy) {
        dom.numMergeSegDy.addEventListener('change', () => {
          const seg = AppState.mergeSegments.find(g => g.uid === AppState.mergeActiveUid);
          if (!seg) return;
          seg.dy = Number(dom.numMergeSegDy.value) || 0;
          renderMergePanel(); renderPlot();
        });
      }
      if (dom.chkMergeAllowX) {
        dom.chkMergeAllowX.addEventListener('change', () => {
          AppState.mergeAllowX = dom.chkMergeAllowX.checked;
          renderMergePanel();
        });
      }
      if (dom.numMergeSegDx) {
        dom.numMergeSegDx.addEventListener('change', () => {
          const seg = AppState.mergeSegments.find(g => g.uid === AppState.mergeActiveUid);
          if (!seg) return;
          seg.dx = Number(dom.numMergeSegDx.value) || 0;
          renderMergePanel(); renderPlot();
        });
      }
      if (dom.mergeSmoothBtns) {
        dom.mergeSmoothBtns.forEach(btn => btn.addEventListener('click', () => {
          AppState.mergeSmoothMode = btn.dataset.mergeSmooth;
          renderMergePanel(); renderPlot();
        }));
      }
      if (dom.rngMergeBlendW) {
        dom.rngMergeBlendW.addEventListener('input', () => {
          AppState.mergeBlendWidth = Number(dom.rngMergeBlendW.value) || 0.03;
          if (dom.lblMergeBlendW) dom.lblMergeBlendW.textContent = AppState.mergeBlendWidth.toFixed(3);
          renderPlot();
        });
      }
      if (dom.chkMergeIsolate) {
        dom.chkMergeIsolate.addEventListener('change', () => {
          AppState.mergeIsolateView = dom.chkMergeIsolate.checked;
          renderPlot();
        });
      }
      if (dom.selMergeTargetDs) {
        dom.selMergeTargetDs.addEventListener('change', () => {
          AppState.mergeTargetDsId = dom.selMergeTargetDs.value;
        });
      }
      if (dom.selMergeOtherAct) {
        dom.selMergeOtherAct.addEventListener('change', () => {
          AppState.mergeOtherAction = dom.selMergeOtherAct.value;
        });
      }
      if (dom.btnConfirmMerge) {
        dom.btnConfirmMerge.addEventListener('click', () => {
          if (AppState.mergeSegments.length < 2) return;
          const merged = computeMergedCurve(AppState.mergeSegments, AppState.mergeSmoothMode, AppState.mergeBlendWidth);
          if (!merged || merged.x.length < 2) { alert('合成曲线点数不足，请检查所选片段。'); return; }
          const targetDsId = (dom.selMergeTargetDs && dom.selMergeTargetDs.value) ? dom.selMergeTargetDs.value : AppState.activeDatasetId;
          if (targetDsId && targetDsId !== AppState.activeDatasetId) switchDataset(targetDsId);
          const customName = dom.txtMergeOutName ? dom.txtMergeOutName.value.trim() : '';
          const outName = customName || `衔接合并_${AppState.mergeOutCounter++}`;
          const otherAct = dom.selMergeOtherAct ? dom.selMergeOtherAct.value : AppState.mergeOtherAction;
          const needRows = merged.x.length;
          while (AppState.rawRows.length < needRows) {
            AppState.rawRows.push(new Array(Math.max(2, AppState.colNames.length)).fill(''));
          }
          const newSeries = {
            id: `s_merge_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
            name: outName,
            xCol: -1, yCol: -1,
            color: PALETTE[AppState.series.length % PALETTE.length],
            visible: true,
            isSimulated: false,
            origX: Float64Array.from(merged.x),
            origY: Float64Array.from(merged.y),
            curX: Float64Array.from(merged.x),
            curY: Float64Array.from(merged.y)
          };
          if (otherAct === 'hide') {
            AppState.series.forEach(ser => { ser.visible = false; });
          } else if (otherAct === 'archive') {
            if (!Array.isArray(AppState.archivedSeries)) AppState.archivedSeries = [];
            while (AppState.series.length > 0) {
              AppState.archivedSeries.push(AppState.series.shift());
            }
          }
          AppState.series.push(newSeries);
          AppState.activeSeriesIdx = AppState.series.length - 1;
          AppState.selectedSeriesIds = new Set([newSeries.id]);
          AppState.lastSeriesAnchorIdx = AppState.activeSeriesIdx;
          const segCnt = AppState.mergeSegments.length;
          AppState.mergeSegments = [];
          AppState.mergeActiveUid = null;
          AppState.mergeIsolateView = false;
          if (dom.txtMergeOutName) dom.txtMergeOutName.value = '';
          renderDatasetTabs();
          renderMergePanel();
          fitViewToData();
          refreshAll();
          const actTxt = otherAct === 'archive' ? '，其余原曲线已折叠至左侧底部（随时可恢复）' : (otherAct === 'hide' ? '，其余原曲线已隐藏' : '');
          setStatus(`已完成 ${segCnt} 段衔接合并 → 新曲线「${outName}」（${merged.x.length} 点）${actTxt}。`);
        });
      }

      // 3 大模式切换
      dom.tabEditGroup.addEventListener('click', () => setWorkGroup('edit'));
      dom.tabStatGroup.addEventListener('click', () => setWorkGroup('stat'));
      dom.tabCalcGroup.addEventListener('click', () => setWorkGroup('calc'));
      dom.modeBtns.forEach(btn => btn.addEventListener('click', () => setMode(btn.dataset.mode)));

      dom.peakSubBtns.forEach(btn => btn.addEventListener('click', () => setMode(btn.dataset.peakSub)));
      dom.selPeakTiltScope.addEventListener('change', () => { AppState.peakTiltScope = dom.selPeakTiltScope.value; updatePeakTiltControls(); renderPlot(); });
      dom.selPeakTiltDensify.addEventListener('change', () => { AppState.peakTiltDensify = Number(dom.selPeakTiltDensify.value) || 1; reapplyLastLiveOp('peak_tilt', false); });
      dom.rngPeakTiltPos.addEventListener('input', () => {
        const v = Number(dom.rngPeakTiltPos.value) || 0;
        dom.lblPeakTiltPos.textContent = `${v > 0 ? '+' : ''}${v}%`;
        const s = getActiveSeries(), ts = AppState.peakTiltSelection;
        if (!s || !ts) return;
        if (!AppState.lastLiveOp || AppState.lastLiveOp.type !== 'peak_tilt' || AppState.lastLiveOp.datasetId !== AppState.activeDatasetId) {
          const idxs = getSelectedSeriesIndices(AppState.peakTiltScope);
          const snaps = [];
          for (const i of idxs) {
            const ser = AppState.series[i], rg = findIndexRangeByX(ser.curX, ts.xStart, ts.xEnd);
            if (rg.idxStart >= 0 && rg.idxEnd > rg.idxStart + 2) snaps.push({ seriesIdx: i, idxStart: rg.idxStart, idxEnd: rg.idxEnd, baseX: new Float64Array(ser.curX), baseY: new Float64Array(ser.curY) });
          }
          if (!snaps.length) return;
          pushHistoryBatch(`峰位倾斜 (${snaps.length}条曲线)`, snaps.map(o => o.seriesIdx));
          AppState.lastLiveOp = { type: 'peak_tilt', datasetId: AppState.activeDatasetId, snapshots: snaps };
        }
        reapplyLastLiveOp('peak_tilt', true);
      });
      dom.rngPeakTiltPos.addEventListener('change', () => {
        reapplyLastLiveOp('peak_tilt', false);
      });
      dom.btnPeakTiltCenter.addEventListener('click', () => {
        const s = getActiveSeries(), ts = AppState.peakTiltSelection; if (!s || !ts) return;
        const idxs = getSelectedSeriesIndices(AppState.peakTiltScope);
        const matched = idxs.filter(i => { const rg = findIndexRangeByX(AppState.series[i].curX, ts.xStart, ts.xEnd); return rg.idxStart >= 0 && rg.idxEnd > rg.idxStart + 2; });
        if (!matched.length) return;
        pushHistoryBatch(`峰顶居中扶正 (${matched.length}条曲线)`, matched);
        for (const i of matched) {
          const ser = AppState.series[i], rg = findIndexRangeByX(ser.curX, ts.xStart, ts.xEnd);
          const r = computeLocalPeakTilt(ser.curX, ser.curY, rg.idxStart, rg.idxEnd, 0.5, AppState.peakTiltDensify);
          ser.curX = r.curX; ser.curY = r.curY;
          if (r.added > 0) remapStatsAfterDensify(i);
        }
        updatePeakTiltControls();
        setStatus(`已一键将 ${matched.length} 条曲线的峰顶居中扶正（峰底锚定、峰高不变）。`);
        refreshAll();
      });
      dom.btnClearPeakTiltSel.addEventListener('click', () => { AppState.peakTiltSelection = null; updatePeakTiltControls(); renderPlot(); });

      // 峰型对称（半峰宽与左右拖尾实时联动）
      const ensurePeakSymLiveOp = () => {
        const s = getActiveSeries(), ss = AppState.peakSymSelection;
        if (!s || !ss) return false;
        if (AppState.lastLiveOp && AppState.lastLiveOp.type === 'peak_sym' && AppState.lastLiveOp.datasetId === AppState.activeDatasetId) return true;
        const idxs = getSelectedSeriesIndices(AppState.peakSymScope);
        const snaps = [];
        for (const i of idxs) {
          const ser = AppState.series[i], rg = findIndexRangeByX(ser.curX, ss.xStart, ss.xEnd);
          if (rg.idxStart >= 0 && rg.idxEnd > rg.idxStart + 2) snaps.push({ seriesIdx: i, idxStart: rg.idxStart, idxEnd: rg.idxEnd, baseX: new Float64Array(ser.curX), baseY: new Float64Array(ser.curY) });
        }
        if (!snaps.length) return false;
        pushHistoryBatch(`峰型对称调整 (${snaps.length}条曲线)`, snaps.map(o => o.seriesIdx));
        AppState.lastLiveOp = { type: 'peak_sym', datasetId: AppState.activeDatasetId, snapshots: snaps };
        return true;
      };
      dom.selPeakSymScope.addEventListener('change', () => {
        AppState.peakSymScope = dom.selPeakSymScope.value;
        if (AppState.lastLiveOp && AppState.lastLiveOp.type === 'peak_sym') AppState.lastLiveOp = null;
        updatePeakSymControls(); renderPlot();
      });
      dom.rngPeakSymFwhm.addEventListener('input', () => {
        AppState.peakSymFwhm = Number(dom.rngPeakSymFwhm.value) || 100;
        dom.lblPeakSymFwhm.textContent = `${AppState.peakSymFwhm}%`;
        if (ensurePeakSymLiveOp()) reapplyLastLiveOp('peak_sym', true);
      });
      dom.rngPeakSymFwhm.addEventListener('change', () => { reapplyLastLiveOp('peak_sym', false); });
      dom.rngPeakSymSkew.addEventListener('input', () => {
        AppState.peakSymSkew = Number(dom.rngPeakSymSkew.value) || 0;
        dom.lblPeakSymSkew.textContent = `${AppState.peakSymSkew > 0 ? '+' : ''}${AppState.peakSymSkew}%`;
        if (ensurePeakSymLiveOp()) reapplyLastLiveOp('peak_sym', true);
      });
      dom.rngPeakSymSkew.addEventListener('change', () => { reapplyLastLiveOp('peak_sym', false); });
      if (dom.rngPeakSymRipple) {
        dom.rngPeakSymRipple.addEventListener('input', () => {
          AppState.peakSymRipple = Number(dom.rngPeakSymRipple.value) || 0;
          if (dom.lblPeakSymRipple) dom.lblPeakSymRipple.textContent = `${AppState.peakSymRipple}%`;
          if (ensurePeakSymLiveOp()) reapplyLastLiveOp('peak_sym', true);
        });
        dom.rngPeakSymRipple.addEventListener('change', () => { reapplyLastLiveOp('peak_sym', false); });
      }
      if (dom.btnPeakSymReseed) {
        dom.btnPeakSymReseed.addEventListener('click', () => {
          AppState.peakSymSeed = Math.floor(Math.random() * 9999) + 1;
          if (AppState.peakSymRipple <= 0) {
            AppState.peakSymRipple = 30;
            updatePeakSymControls();
          }
          if (ensurePeakSymLiveOp()) reapplyLastLiveOp('peak_sym', false);
          setStatus('已切换一组新的实测微起伏波形（峰位/峰高不变）。');
        });
      }
      dom.chkPeakSymGrad.addEventListener('change', () => {
        AppState.peakSymGrad = dom.chkPeakSymGrad.checked;
        if (ensurePeakSymLiveOp()) reapplyLastLiveOp('peak_sym', false);
      });
      dom.btnPeakSymReset.addEventListener('click', () => {
        AppState.peakSymFwhm = 100; AppState.peakSymSkew = 0; AppState.peakSymRipple = 0;
        updatePeakSymControls();
        reapplyLastLiveOp('peak_sym', false);
        setStatus('已将峰型对称参数复位至 100% / 0% / 0%。');
      });
      dom.btnClearPeakSymSel.addEventListener('click', () => {
        AppState.peakSymSelection = null;
        AppState.peakSymFwhm = 100; AppState.peakSymSkew = 0; AppState.peakSymRipple = 0;
        if (AppState.lastLiveOp && AppState.lastLiveOp.type === 'peak_sym') AppState.lastLiveOp = null;
        updatePeakSymControls(); renderPlot();
      });

      // 编辑参数（全面板支持最近一次操作的实时联动更新）
      dom.adjustSubBtns.forEach(btn => btn.addEventListener('click', () => { setMode(btn.dataset.adjustSub); updateCanvasCursor(); renderPlot(); }));
      dom.interpMethodBtns.forEach(btn => btn.addEventListener('click', () => {
        AppState.interpMethod = btn.dataset.interpMethod;
        dom.interpMethodBtns.forEach(b => b.classList.toggle('active', b.dataset.interpMethod === AppState.interpMethod));
        reapplyLastLiveOp('erase', false);
      }));
      dom.numAnchorSpan.addEventListener('change', () => { AppState.anchorSpan = Math.max(2, Math.min(50, Number(dom.numAnchorSpan.value) || 6)); reapplyLastLiveOp('erase', false); });
      dom.chkKeepNoise.addEventListener('change', () => { AppState.keepNoise = dom.chkKeepNoise.checked; reapplyLastLiveOp('erase', false); });
      function updateSmoothMethodUI() {
        if (AppState.smoothMethod === 'moving') AppState.smoothMethod = 'gaussian';
        const isAkima = AppState.smoothMethod === 'akima';
        const isFillet = AppState.smoothMethod === 'fillet';
        dom.smoothMethodBtns.forEach(b => b.classList.toggle('active', b.dataset.smoothMethod === AppState.smoothMethod));
        dom.smoothWinWrap.style.display = (isAkima || isFillet) ? 'none' : '';
        dom.smoothIterWrap.style.display = (isAkima || isFillet) ? 'none' : '';
        if (dom.smoothFilletWrap) dom.smoothFilletWrap.style.display = isFillet ? '' : 'none';
        dom.smoothUpsampleBtns.style.display = isAkima ? 'flex' : 'none';
        if (isAkima && AppState.smoothDensify <= 1) {
          AppState.smoothDensify = 4;
          dom.selSmoothDensify.value = '4';
        }
      }
      window.updateSmoothMethodUI = updateSmoothMethodUI;
      if (dom.selSmoothScope) dom.selSmoothScope.addEventListener('change', () => { AppState.smoothScope = dom.selSmoothScope.value; });
      dom.smoothMethodBtns.forEach(btn => btn.addEventListener('click', () => {
        AppState.smoothMethod = btn.dataset.smoothMethod;
        updateSmoothMethodUI();
        reapplyLastLiveOp('smooth', false);
        if (AppState.smoothMethod === 'akima') setStatus('已切换为「保峰样条加密」：不改变原始实测点与峰强，可框选峰区或点下方按钮一键圆润整条/全部可见曲线。');
        else if (AppState.smoothMethod === 'fillet') setStatus('已切换为「拐角倒圆」：框选峰脚与基线的硬拐角区间，自动柔和倒圆且零下凹过冲（支持批量多选）。');
      }));
      if (dom.rngSmoothFillet) {
        dom.rngSmoothFillet.addEventListener('input', () => { AppState.smoothFillet = Number(dom.rngSmoothFillet.value) || 75; dom.lblSmoothFillet.textContent = `${AppState.smoothFillet}%`; reapplyLastLiveOp('smooth', true); });
        dom.rngSmoothFillet.addEventListener('change', () => { reapplyLastLiveOp('smooth', false); });
      }
      dom.rngSmoothWin.addEventListener('input', () => { AppState.smoothWindow = Number(dom.rngSmoothWin.value); dom.lblSmoothWin.textContent = String(AppState.smoothWindow); reapplyLastLiveOp('smooth', true); });
      dom.rngSmoothWin.addEventListener('change', () => { reapplyLastLiveOp('smooth', false); });
      dom.numSmoothIter.addEventListener('change', () => { AppState.smoothIter = Math.max(1, Math.min(10, Number(dom.numSmoothIter.value) || 1)); reapplyLastLiveOp('smooth', false); });
      dom.selSmoothDensify.addEventListener('change', () => { AppState.smoothDensify = Math.max(1, Math.min(8, Number(dom.selSmoothDensify.value) || 1)); reapplyLastLiveOp('smooth', false); });
      const runBatchUpsample = (allVisible) => {
        const idxs = allVisible
          ? AppState.series.map((ser, i) => (ser.visible ? i : -1)).filter(i => i >= 0)
          : (getActiveSeries() ? [AppState.activeSeriesIdx] : []);
        if (idxs.length === 0) return;
        const factor = Math.max(2, Math.min(8, AppState.smoothDensify > 1 ? AppState.smoothDensify : 4));
        pushHistoryBatch(`保峰样条加密 ${factor}× (${idxs.length}条曲线)`, idxs);
        let totalAdded = 0;
        for (const i of idxs) {
          const ser = AppState.series[i];
          if (!ser || ser.curX.length < 3) continue;
          const res = densifySegmentMakima(ser.curX, ser.curY, 0, ser.curX.length - 1, factor);
          ser.curX = res.curX; ser.curY = res.curY;
          totalAdded += res.added;
          remapStatsAfterDensify(i);
        }
        setStatus(`已完成 ${idxs.length} 条曲线的 ${factor}× 保峰样条加密（共新增 ${totalAdded} 点，严格穿过原始实测点、零削峰）。`);
        refreshAll();
      };
      dom.btnUpsampleActive.addEventListener('click', () => runBatchUpsample(false));
      dom.btnUpsampleVisible.addEventListener('click', () => runBatchUpsample(true));
      if (dom.peakShiftMultiBtns) {
        dom.peakShiftMultiBtns.forEach(btn => btn.addEventListener('click', () => {
          AppState.peakShiftMulti = btn.dataset.peakShiftMulti === 'multi';
          updatePeakShiftControls();
          setStatus(AppState.peakShiftMulti ? '已切换「多峰同步」：可连续框选多个峰区，拖动任意紫区即可全部一起挪位。' : '已切换「单峰选区」：框选单个峰区挪位（按住 Ctrl/Shift 仍可快捷追加多峰）。');
        }));
      }
      if (dom.selPeakShiftScope) {
        dom.selPeakShiftScope.addEventListener('change', () => {
          AppState.peakShiftScope = dom.selPeakShiftScope.value;
          updatePeakShiftControls(); renderPlot();
        });
      }
      if (dom.peakShiftZoneList) {
        dom.peakShiftZoneList.addEventListener('click', e => {
          const btn = e.target.closest('[data-del-peak-sel]');
          if (!btn) return;
          const idx = Number(btn.dataset.delPeakSel);
          if (Array.isArray(AppState.peakSelections) && idx >= 0 && idx < AppState.peakSelections.length) {
            AppState.peakSelections.splice(idx, 1);
            AppState.peakSelection = AppState.peakSelections[0] || null;
            updatePeakShiftControls(); renderPlot();
          }
        });
      }
      dom.peakBaseBtns.forEach(btn => btn.addEventListener('click', () => {
        AppState.peakBaseMethod = btn.dataset.peakBase;
        dom.peakBaseBtns.forEach(b => b.classList.toggle('active', b.dataset.peakBase === AppState.peakBaseMethod));
      }));
      dom.btnApplyPeakShift.addEventListener('click', () => {
        const s = getActiveSeries(), sels = Array.isArray(AppState.peakSelections) ? AppState.peakSelections : [];
        if (!s || sels.length === 0) return;
        const shiftX = Number(dom.numPeakShiftX.value); if (Number.isNaN(shiftX) || shiftX === 0) return;
        const targetIdxs = getSelectedSeriesIndices(AppState.peakShiftScope);
        const jobs = [];
        for (const i of targetIdxs) {
          const ser = AppState.series[i];
          const ranges = [];
          for (const ps of sels) {
            const rng = findIndexRangeByX(ser.curX, ps.xStart, ps.xEnd);
            if (rng.idxStart >= 0 && rng.idxEnd > rng.idxStart + 1) ranges.push(rng);
          }
          if (ranges.length > 0) jobs.push({ seriesIdx: i, ranges });
        }
        if (jobs.length === 0) return;
        const peakTag = sels.length > 1 ? `${sels.length}峰同步` : '单峰';
        const serTag = jobs.length > 1 ? `${jobs.length}条曲线` : AppState.series[jobs[0].seriesIdx].name;
        pushHistoryBatch(`峰精确挪位·${peakTag} ΔX=${shiftX} (${serTag})`, jobs.map(j => j.seriesIdx));
        for (const job of jobs) {
          const ser = AppState.series[job.seriesIdx];
          ser.curY = computeMultiPeakShift(ser.curX, ser.curY, job.ranges, shiftX, AppState.peakBaseMethod);
        }
        AppState.peakSelections = sels.map(ps => {
          const nxStart = ps.xStart + shiftX, nxEnd = ps.xEnd + shiftX;
          const rng = findIndexRangeByX(s.curX, nxStart, nxEnd);
          return (rng.idxStart >= 0 && rng.idxEnd > rng.idxStart + 1)
            ? { seriesId: s.id, idxStart: rng.idxStart, idxEnd: rng.idxEnd, xStart: Math.min(s.curX[rng.idxStart], s.curX[rng.idxEnd]), xEnd: Math.max(s.curX[rng.idxStart], s.curX[rng.idxEnd]) }
            : { ...ps, xStart: nxStart, xEnd: nxEnd };
        });
        AppState.peakSelection = AppState.peakSelections[0] || null;
        updatePeakShiftControls();
        setStatus(`已完成 ${sels.length > 1 ? `${sels.length} 个峰同步` : '单峰'}精确挪位 ΔX = ${formatTick(shiftX)}${jobs.length > 1 ? `（共 ${jobs.length} 条曲线）` : ''}。`);
        refreshAll();
      });
      dom.btnClearPeakSel.addEventListener('click', () => { AppState.peakSelection = null; AppState.peakSelections = []; updatePeakShiftControls(); renderPlot(); });
      dom.moveAxisBtns.forEach(btn => btn.addEventListener('click', () => {
        AppState.moveAxis = btn.dataset.moveAxis;
        dom.moveAxisBtns.forEach(b => b.classList.toggle('active', b.dataset.moveAxis === AppState.moveAxis));
      }));
      dom.rngCompressScale.addEventListener('input', () => {
        AppState.moveCompressScale = Number(dom.rngCompressScale.value) || 0;
        dom.lblCompressScale.textContent = `${AppState.moveCompressScale}%`;
        reapplyLastLiveOp('move_compress', true);
      });
      dom.rngCompressScale.addEventListener('change', () => { reapplyLastLiveOp('move_compress', false); });
      dom.btnApplyCompress.addEventListener('click', () => {
        const s = getActiveSeries(), ms = AppState.moveSelection;
        if (!s || !ms || ms.seriesId !== s.id) return;
        const ratio = Math.max(0, Math.min(1, (Number(dom.rngCompressScale.value) || 0) / 100));
        if (ratio <= 0) return;
        const refBaseY = estimateLocalRefBaseY(s.curY, ms.idxStart, ms.idxEnd, AppState.moveTargetY);
        const snap = { seriesIdx: AppState.activeSeriesIdx, idxStart: ms.idxStart, idxEnd: ms.idxEnd, baseX: new Float64Array(s.curX), baseY: new Float64Array(s.curY) };
        pushHistory(`框选压向基线 ${Math.round(ratio * 100)}% (${s.name})`);
        const res = computeLocalYCompress(s.curX, s.curY, ms.idxStart, ms.idxEnd, ratio, AppState.blRegionFeather, refBaseY, AppState.blRegionDensify);
        s.curX = res.curX; s.curY = res.curY;
        if (res.added > 0) remapStatsAfterDensify(AppState.activeSeriesIdx);
        const { idxStart, idxEnd } = findIndexRangeByX(s.curX, ms.xStart, ms.xEnd);
        if (idxStart >= 0 && idxEnd >= idxStart + 1) AppState.moveSelection = { seriesId: s.id, idxStart, idxEnd, xStart: Math.min(s.curX[idxStart], s.curX[idxEnd]), xEnd: Math.max(s.curX[idxStart], s.curX[idxEnd]) };
        AppState.lastLiveOp = { type: 'move_compress', datasetId: AppState.activeDatasetId, refBaseY, snapshots: [snap] };
        setStatus(`已完成「${s.name}」框选压向基线（程度 ${Math.round(ratio * 100)}%，基线 Y=${formatTick(refBaseY)}，保留微起伏）。`);
        refreshAll();
      });
      dom.numTargetBaseY.addEventListener('input', () => {
        const v = dom.numTargetBaseY.value.trim();
        AppState.moveTargetY = v === '' ? NaN : Number(v);
        updateMoveControls(); renderPlot();
      });
      dom.btnPickBaseY.addEventListener('click', () => {
        AppState.movePickingRefY = !AppState.movePickingRefY;
        dom.btnPickBaseY.classList.toggle('btn-primary', AppState.movePickingRefY);
        dom.btnPickBaseY.textContent = AppState.movePickingRefY ? '点击图上参考基线...' : '吸取参考 Y';
        if (AppState.movePickingRefY) setStatus('请在图上点击另一侧参考基线，自动吸取其 Y 高度。');
        updateCanvasCursor();
      });
      dom.btnAlignBaseY.addEventListener('click', () => {
        const s = getActiveSeries(), ms = AppState.moveSelection;
        if (!s || !ms || ms.seriesId !== s.id || Number.isNaN(AppState.moveTargetY)) return;
        let sumY = 0, cnt = 0;
        for (let i = ms.idxStart; i <= Math.min(s.curY.length - 1, ms.idxEnd); i++) if (!Number.isNaN(s.curY[i])) { sumY += s.curY[i]; cnt++; }
        if (cnt === 0) return;
        const dy = AppState.moveTargetY - (sumY / cnt);
        pushHistory(`框选基线齐平对齐 (${s.name})`);
        const res = computeLocalRegionMove(s.curX, s.curY, ms.idxStart, ms.idxEnd, 0, dy, AppState.blRegionFeather, null, AppState.blRegionDensify);
        s.curX = res.curX; s.curY = res.curY;
        if (res.added > 0) remapStatsAfterDensify(AppState.activeSeriesIdx);
        const { idxStart, idxEnd } = findIndexRangeByX(s.curX, ms.xStart, ms.xEnd);
        if (idxStart >= 0 && idxEnd >= idxStart + 1) AppState.moveSelection = { seriesId: s.id, idxStart, idxEnd, xStart: Math.min(s.curX[idxStart], s.curX[idxEnd]), xEnd: Math.max(s.curX[idxStart], s.curX[idxEnd]) };
        setStatus(`已将选区基线对齐至 Y = ${formatScientificNice(AppState.moveTargetY)}（ΔY=${formatTick(dy)}${res.added > 0 ? `，加密+${res.added}点` : ''}）。`);
        refreshAll();
      });
      dom.btnClearMoveSel.addEventListener('click', () => { AppState.moveSelection = null; AppState.movePickingRefY = false; dom.btnPickBaseY.classList.remove('btn-primary'); dom.btnPickBaseY.textContent = '吸取参考 Y'; updateMoveControls(); renderPlot(); });
      if (dom.selMoveCurveScope) {
        dom.selMoveCurveScope.addEventListener('change', () => { AppState.moveCurveScope = dom.selMoveCurveScope.value; });
      }
      dom.btnApplyMove.addEventListener('click', () => {
        const targetIdxs = getSelectedSeriesIndices(AppState.moveCurveScope);
        if (targetIdxs.length === 0) return;
        const dx = Number(dom.numMoveDx.value) || 0, dy = Number(dom.numMoveDy.value) || 0; if (dx === 0 && dy === 0) return;
        const label = targetIdxs.length > 1 ? `整体精确平移 (${targetIdxs.length}条曲线)` : `整体精确平移 (${AppState.series[targetIdxs[0]].name})`;
        pushHistoryBatch(label, targetIdxs);
        for (const idx of targetIdxs) {
          const ser = AppState.series[idx];
          for (let i = 0; i < ser.curX.length; i++) { ser.curX[i] += dx; ser.curY[i] += dy; }
        }
        setStatus(`已完成 ${targetIdxs.length} 条曲线的整体精确平移（ΔX=${formatTick(dx)}, ΔY=${formatTick(dy)}）。`);
        refreshAll();
      });
      function updateBlModeUI() {
        const isRegion = AppState.blMode === 'region';
        const isAlign = isRegion && AppState.blRegionSub === 'align';
        dom.blModeBtns.forEach(b => b.classList.toggle('active', b.dataset.blMode === AppState.blMode));
        dom.blWholeWrap.style.display = isRegion ? 'none' : '';
        dom.blRegionWrap.style.display = isRegion ? '' : 'none';
        dom.blRegionSubBtns.forEach(b => b.classList.toggle('active', b.dataset.blRegionSub === AppState.blRegionSub));
        dom.blRegionAutoWrap.style.display = isAlign ? 'none' : '';
        dom.blRegionAlignWrap.style.display = isAlign ? '' : 'none';
        if (dom.blRegionHintText) {
          dom.blRegionHintText.textContent = isAlign
            ? '第1步横向框选区域；第2步按住蓝色选区上下压向基线，或吸取参考 Y 后点「齐平对齐」。'
            : '横向框选区域，松手自动将区内数据强制抹平至区外曲线处 Y 高度，连成平滑横线（纵坐标略有微差，不完全相同）。';
        }
        updateMoveControls();
      }
      window.updateBlModeUI = updateBlModeUI;
      if (dom.brushModeBtns) {
        dom.brushModeBtns.forEach(btn => btn.addEventListener('click', () => {
          AppState.brushMode = btn.dataset.brushMode;
          updateBrushControls(); updateCanvasCursor(); renderPlot();
          setStatus(AppState.brushMode === 'scale'
            ? '已切换「保形调峰高」：横向框选峰区后，按住绿色选区上下拖动或调倍率滑块。'
            : (AppState.brushMode === 'fit'
              ? '已切换「区间贴合」：横向框选区间（框外不动），可按住橙区上下推拉或选参考曲线一键贴合。'
              : '已切换「自由笔刷」：按住当前曲线上下拖动，影响半径按 X 跨度 % 自适应。'));
        }));
      }
      if (dom.selBrushScaleScope) {
        dom.selBrushScaleScope.addEventListener('change', () => {
          AppState.brushScaleScope = dom.selBrushScaleScope.value;
          updateBrushControls(); renderPlot();
        });
      }
      const applyBrushScaleSlider = (isFinal) => {
        const bs = AppState.brushScaleSelection, s = getActiveSeries();
        if (!bs || !s) return;
        const pct = Number(dom.rngBrushScalePct.value) || 100;
        dom.lblBrushScalePct.textContent = `${pct}%`;
        const scale = pct / 100;
        let snaps = (AppState.lastLiveOp && AppState.lastLiveOp.type === 'brush_scale' && AppState.lastLiveOp.datasetId === AppState.activeDatasetId)
          ? AppState.lastLiveOp.snapshots : null;
        if (!snaps || snaps.length === 0) {
          const targetIdxs = getSelectedSeriesIndices(AppState.brushScaleScope);
          snaps = [];
          for (const i of targetIdxs) {
            const ser = AppState.series[i];
            const rng = findIndexRangeByX(ser.curX, bs.xStart, bs.xEnd);
            if (rng.idxStart >= 0 && rng.idxEnd > rng.idxStart + 1) {
              let bestIdx = rng.idxStart, bestAbs = -1;
              for (let k = rng.idxStart; k <= rng.idxEnd; k++) {
                const dev = Math.abs(ser.curY[k] - computeSlopeBaselineAt(ser.curX, ser.curY, rng.idxStart, rng.idxEnd, k));
                if (!Number.isNaN(dev) && dev > bestAbs) { bestAbs = dev; bestIdx = k; }
              }
              const baseAtPeak = computeSlopeBaselineAt(ser.curX, ser.curY, rng.idxStart, rng.idxEnd, bestIdx);
              snaps.push({ seriesIdx: i, idxStart: rng.idxStart, idxEnd: rng.idxEnd, peakIdx: bestIdx, baseAtPeak, h0: ser.curY[bestIdx] - baseAtPeak, baseY: new Float64Array(ser.curY) });
            }
          }
          if (snaps.length === 0) return;
          pushHistoryBatch(`保形调峰高 (${snaps.length > 1 ? `${snaps.length}条曲线` : AppState.series[snaps[0].seriesIdx].name})`, snaps.map(o => o.seriesIdx));
          AppState.lastLiveOp = { type: 'brush_scale', datasetId: AppState.activeDatasetId, snapshots: snaps };
        }
        for (const snap of snaps) {
          const ser = AppState.series[snap.seriesIdx];
          if (ser) ser.curY = computeConformalPeakScale(ser.curX, snap.baseY, snap.idxStart, snap.idxEnd, scale);
        }
        const pSnap = snaps.find(o => o.seriesIdx === AppState.activeSeriesIdx) || snaps[0];
        if (pSnap && dom.numBrushTargetPeakY && AppState.series[pSnap.seriesIdx]) {
          dom.numBrushTargetPeakY.value = Number(AppState.series[pSnap.seriesIdx].curY[pSnap.peakIdx].toPrecision(6));
        }
        if (isFinal) {
          setStatus(`已完成 ${snaps.length} 条曲线的保形调峰高（倍率 ${pct}%）。`);
          refreshAll();
        } else {
          syncLodLiveDuringDrag(); renderPlot();
        }
      };
      if (dom.rngBrushScalePct) {
        dom.rngBrushScalePct.addEventListener('input', () => applyBrushScaleSlider(false));
        dom.rngBrushScalePct.addEventListener('change', () => applyBrushScaleSlider(true));
      }
      if (dom.btnApplyBrushTargetY) {
        dom.btnApplyBrushTargetY.addEventListener('click', () => {
          const bs = AppState.brushScaleSelection, s = getActiveSeries();
          if (!bs || !s) return;
          const targetY = Number(dom.numBrushTargetPeakY.value);
          if (!Number.isFinite(targetY)) return;
          const targetIdxs = getSelectedSeriesIndices(AppState.brushScaleScope);
          const jobs = [];
          for (const i of targetIdxs) {
            const ser = AppState.series[i];
            const rng = findIndexRangeByX(ser.curX, bs.xStart, bs.xEnd);
            if (rng.idxStart >= 0 && rng.idxEnd > rng.idxStart + 1) {
              let bestIdx = rng.idxStart, bestAbs = -1;
              for (let k = rng.idxStart; k <= rng.idxEnd; k++) {
                const dev = Math.abs(ser.curY[k] - computeSlopeBaselineAt(ser.curX, ser.curY, rng.idxStart, rng.idxEnd, k));
                if (!Number.isNaN(dev) && dev > bestAbs) { bestAbs = dev; bestIdx = k; }
              }
              const baseAtPeak = computeSlopeBaselineAt(ser.curX, ser.curY, rng.idxStart, rng.idxEnd, bestIdx);
              const h0 = ser.curY[bestIdx] - baseAtPeak;
              if (Math.abs(h0) > 1e-15) jobs.push({ seriesIdx: i, idxStart: rng.idxStart, idxEnd: rng.idxEnd, peakIdx: bestIdx, baseAtPeak, h0, baseY: new Float64Array(ser.curY) });
            }
          }
          if (jobs.length === 0) return;
          const pJob = jobs.find(j => j.seriesIdx === AppState.activeSeriesIdx) || jobs[0];
          const scale = Math.max(0.05, Math.min(6.0, (targetY - pJob.baseAtPeak) / pJob.h0));
          pushHistoryBatch(`保形调峰高 → Ip=${formatScientificNice(targetY)} (${jobs.length > 1 ? `${jobs.length}条曲线` : AppState.series[pJob.seriesIdx].name})`, jobs.map(j => j.seriesIdx));
          for (const j of jobs) {
            const ser = AppState.series[j.seriesIdx];
            ser.curY = computeConformalPeakScale(ser.curX, j.baseY, j.idxStart, j.idxEnd, scale);
          }
          AppState.lastLiveOp = { type: 'brush_scale', datasetId: AppState.activeDatasetId, snapshots: jobs };
          const pct = Math.round(scale * 100);
          if (dom.rngBrushScalePct) { dom.rngBrushScalePct.value = String(Math.max(10, Math.min(300, pct))); dom.lblBrushScalePct.textContent = `${pct}%`; }
          setStatus(`已将峰高保形调至 Ip = ${formatScientificNice(targetY)}（倍率 ${pct}%，共 ${jobs.length} 条曲线）。`);
          refreshAll();
        });
      }
      if (dom.btnClearBrushSel) {
        dom.btnClearBrushSel.addEventListener('click', () => {
          AppState.brushScaleSelection = null;
          if (AppState.lastLiveOp && AppState.lastLiveOp.type === 'brush_scale') AppState.lastLiveOp = null;
          updateBrushControls(); renderPlot();
        });
      }
      if (dom.selBrushFitRef) {
        dom.selBrushFitRef.addEventListener('change', () => {
          AppState.brushFitRefId = dom.selBrushFitRef.value;
          if (AppState.lastLiveOp && AppState.lastLiveOp.type === 'brush_fit') AppState.lastLiveOp = null;
          if (dom.rngBrushFitStrength) { dom.rngBrushFitStrength.value = '0'; dom.lblBrushFitStrength.textContent = '0%'; }
          updateBrushControls();
        });
      }
      const applyBrushFitSlider = (pctVal, isFinal) => {
        const bf = AppState.brushFitSelection, s = getActiveSeries();
        const refSer = AppState.series.find(ser => ser.id === AppState.brushFitRefId);
        if (!bf || !s || bf.seriesId !== s.id || !refSer) return;
        const pct = Math.max(0, Math.min(100, Number(pctVal) || 0));
        if (dom.rngBrushFitStrength) dom.rngBrushFitStrength.value = String(pct);
        if (dom.lblBrushFitStrength) dom.lblBrushFitStrength.textContent = `${pct}%`;
        let snap = (AppState.lastLiveOp && AppState.lastLiveOp.type === 'brush_fit' && AppState.lastLiveOp.datasetId === AppState.activeDatasetId && AppState.lastLiveOp.seriesId === s.id)
          ? AppState.lastLiveOp.snap : null;
        if (!snap) {
          const rng = findIndexRangeByX(s.curX, bf.xStart, bf.xEnd);
          if (rng.idxStart < 0 || rng.idxEnd <= rng.idxStart + 1) return;
          snap = { seriesIdx: AppState.activeSeriesIdx, idxStart: rng.idxStart, idxEnd: rng.idxEnd, baseY: new Float64Array(s.curY) };
          pushHistory(`区间贴合至 ${refSer.name} (${s.name})`);
          AppState.lastLiveOp = { type: 'brush_fit', datasetId: AppState.activeDatasetId, seriesId: s.id, snap };
        }
        s.curY = computeRegionFitToRef(s.curX, snap.baseY, refSer.curX, refSer.curY, snap.idxStart, snap.idxEnd, pct / 100);
        if (isFinal) {
          setStatus(`已将「${s.name}」框选段平滑贴合至「${refSer.name}」（强度 ${pct}%，框外未改动，Ctrl+Z 可撤销）。`);
          refreshAll();
        } else {
          syncLodLiveDuringDrag(); renderPlot();
        }
      };
      if (dom.rngBrushFitStrength) {
        dom.rngBrushFitStrength.addEventListener('input', () => applyBrushFitSlider(dom.rngBrushFitStrength.value, false));
        dom.rngBrushFitStrength.addEventListener('change', () => applyBrushFitSlider(dom.rngBrushFitStrength.value, true));
      }
      if (dom.btnApplyBrushFit100) {
        dom.btnApplyBrushFit100.addEventListener('click', () => applyBrushFitSlider(100, true));
      }
      if (dom.btnClearBrushFitSel) {
        dom.btnClearBrushFitSel.addEventListener('click', () => {
          AppState.brushFitSelection = null;
          if (AppState.lastLiveOp && AppState.lastLiveOp.type === 'brush_fit') AppState.lastLiveOp = null;
          if (dom.rngBrushFitStrength) { dom.rngBrushFitStrength.value = '0'; dom.lblBrushFitStrength.textContent = '0%'; }
          updateBrushControls(); renderPlot();
        });
      }
      dom.rngBrushRadius.addEventListener('input', () => {
        AppState.brushRadiusPct = Number(dom.rngBrushRadius.value) || 8;
        dom.lblBrushRadius.textContent = `${AppState.brushRadiusPct.toFixed(1)}%`;
        renderPlot();
      });
      dom.brushKernelBtns.forEach(btn => btn.addEventListener('click', () => {
        AppState.brushKernel = btn.dataset.brushKernel;
        dom.brushKernelBtns.forEach(b => b.classList.toggle('active', b.dataset.brushKernel === AppState.brushKernel));
      }));
      dom.selGlobalBrushScope.addEventListener('change', () => { AppState.globalBrushScope = dom.selGlobalBrushScope.value; });
      dom.numGlobalBrushPeakX.addEventListener('input', () => { const v = dom.numGlobalBrushPeakX.value.trim(); AppState.globalBrushPeakX = v === '' ? NaN : Number(v); if (!reapplyLastLiveOp('peak_reshape', false)) renderPlot(); });
      dom.btnGlobalBrushPickX.addEventListener('click', () => {
        AppState.globalBrushPickingX = !AppState.globalBrushPickingX;
        if (AppState.globalBrushPickingX) { AppState.globalBrushPickingY = false; dom.btnGlobalBrushPickY.classList.remove('btn-primary'); dom.btnGlobalBrushPickY.textContent = '图上吸取 Y'; }
        dom.btnGlobalBrushPickX.classList.toggle('btn-primary', AppState.globalBrushPickingX);
        dom.btnGlobalBrushPickX.textContent = AppState.globalBrushPickingX ? '点击图上顶点 X...' : '图上选顶点 X';
        if (AppState.globalBrushPickingX) setStatus('请在图上点击目标峰顶所在的 X 电位位置。');
      });
      dom.btnGlobalBrushClearX.addEventListener('click', () => {
        AppState.globalBrushPeakX = NaN; dom.numGlobalBrushPeakX.value = '';
        if (!reapplyLastLiveOp('peak_reshape', false)) renderPlot();
        setStatus('已清空自定义顶点 X（采用框选区正中作为顶点 X）。');
      });
      dom.numGlobalBrushBaseY.addEventListener('input', () => { const v = dom.numGlobalBrushBaseY.value.trim(); AppState.globalBrushBaseY = v === '' ? NaN : Number(v); if (!reapplyLastLiveOp('peak_reshape', false)) renderPlot(); });
      dom.btnGlobalBrushPickY.addEventListener('click', () => {
        AppState.globalBrushPickingY = !AppState.globalBrushPickingY;
        if (AppState.globalBrushPickingY) { AppState.globalBrushPickingX = false; dom.btnGlobalBrushPickX.classList.remove('btn-primary'); dom.btnGlobalBrushPickX.textContent = '图上选顶点 X'; }
        dom.btnGlobalBrushPickY.classList.toggle('btn-primary', AppState.globalBrushPickingY);
        dom.btnGlobalBrushPickY.textContent = AppState.globalBrushPickingY ? '点击图上参考高度...' : '图上吸取 Y';
        if (AppState.globalBrushPickingY) setStatus('请在图上点击任意参考基线位置，自动吸取目标基线 Y。');
      });
      dom.btnGlobalBrushAutoY.addEventListener('click', () => {
        const s = getActiveSeries(); if (!s || s.curY.length === 0) return;
        const vals = Array.from(s.curY).filter(Number.isFinite).sort((a, b) => a - b);
        if (!vals.length) return;
        const take = Math.max(1, Math.floor(vals.length * 0.25));
        const avg = vals.slice(0, take).reduce((a, b) => a + b, 0) / take;
        AppState.globalBrushBaseY = avg;
        dom.numGlobalBrushBaseY.value = Number(avg.toPrecision(6));
        if (!reapplyLastLiveOp('peak_reshape', false)) renderPlot();
        setStatus(`已将目标基线设为当前曲线低位均值 Y = ${formatScientificNice(avg)}。`);
      });
      dom.rngGlobalBrushSteep.addEventListener('input', () => { AppState.globalBrushSteep = Number(dom.rngGlobalBrushSteep.value) || 1.6; dom.lblGlobalBrushSteep.textContent = AppState.globalBrushSteep.toFixed(1); reapplyLastLiveOp('peak_reshape', true); });
      dom.rngGlobalBrushSteep.addEventListener('change', () => { reapplyLastLiveOp('peak_reshape', false); });
      dom.rngGlobalBrushOuter.addEventListener('input', () => { AppState.globalBrushOuter = Number(dom.rngGlobalBrushOuter.value) || 0; dom.lblGlobalBrushOuter.textContent = `${AppState.globalBrushOuter.toFixed(1)}%`; reapplyLastLiveOp('peak_reshape', true); });
      dom.rngGlobalBrushOuter.addEventListener('change', () => { reapplyLastLiveOp('peak_reshape', false); });
      dom.selGlobalBrushDensify.addEventListener('change', () => { AppState.globalBrushDensify = Number(dom.selGlobalBrushDensify.value) || 1; reapplyLastLiveOp('peak_reshape', false); });

      // 基线调平与重点微扰区函数已提升至顶层作用域 (v6.16.0 O-1)，保留 window 别名以兼容外部调用
      window.autoFillBaselineMeanY = autoFillBaselineMeanY;
      window.renderBlZoneList = renderBlZoneList;
      window.renderSimZoneList = renderSimZoneList;
      window.renderSimAutoTargetChips = renderSimAutoTargetChips;
      window.syncAutoTargetSimZones = syncAutoTargetSimZones;
      window.hitTestSimZone = hitTestSimZone;

      dom.blModeBtns.forEach(btn => btn.addEventListener('click', () => { AppState.blMode = btn.dataset.blMode; AppState.movePickingRefY = false; dom.btnPickBaseY.classList.remove('btn-primary'); dom.btnPickBaseY.textContent = '吸取参考 Y'; updateBlModeUI(); updateCanvasCursor(); renderPlot(); }));
      dom.blRegionSubBtns.forEach(btn => btn.addEventListener('click', () => { AppState.blRegionSub = btn.dataset.blRegionSub; AppState.movePickingRefY = false; dom.btnPickBaseY.classList.remove('btn-primary'); dom.btnPickBaseY.textContent = '吸取参考 Y'; updateBlModeUI(); updateCanvasCursor(); renderPlot(); }));
      dom.selBlScope.addEventListener('change', () => { AppState.blScope = dom.selBlScope.value; renderPlot(); });
      dom.numBlTargetY.addEventListener('input', () => {
        const v = dom.numBlTargetY.value.trim();
        AppState.blTargetY = v === '' ? NaN : Number(v);
        renderPlot();
      });
      dom.btnBlPickY.addEventListener('click', () => {
        AppState.blPickingY = !AppState.blPickingY;
        dom.btnBlPickY.classList.toggle('btn-primary', AppState.blPickingY);
        dom.btnBlPickY.textContent = AppState.blPickingY ? '点击图上参考高度...' : '图上吸取 Y';
        if (AppState.blPickingY) setStatus('请在图上点击任意参考基线位置，自动吸取目标 Y。');
      });
      dom.btnBlAutoMean.addEventListener('click', () => { autoFillBaselineMeanY(); renderPlot(); setStatus('已将目标基线设为当前非峰区均值。'); });
      dom.btnBlSetZero.addEventListener('click', () => { AppState.blTargetY = 0; dom.numBlTargetY.value = '0'; renderPlot(); setStatus('已将目标基线设为 0。'); });
      dom.blModelBtns.forEach(btn => btn.addEventListener('click', () => {
        AppState.blModel = btn.dataset.blModel;
        dom.blModelBtns.forEach(b => b.classList.toggle('active', b.dataset.blModel === AppState.blModel));
        renderPlot();
      }));
      dom.rngBlStrength.addEventListener('input', () => { AppState.blStrength = Number(dom.rngBlStrength.value) || 85; dom.lblBlStrength.textContent = `${AppState.blStrength}%`; renderPlot(); });
      dom.blProtectBtns.forEach(btn => btn.addEventListener('click', () => {
        AppState.blProtect = btn.dataset.blProtect;
        dom.blProtectBtns.forEach(b => b.classList.toggle('active', b.dataset.blProtect === AppState.blProtect));
        dom.blFeatherWrap.style.display = AppState.blProtect === 'lock' ? '' : 'none';
        renderPlot();
      }));
      dom.rngBlFeather.addEventListener('input', () => { AppState.blFeather = Number(dom.rngBlFeather.value) || 10; dom.lblBlFeather.textContent = String(AppState.blFeather); renderPlot(); });
      dom.rngBlRegionRipple.addEventListener('input', () => { AppState.blRegionRipple = Number(dom.rngBlRegionRipple.value) || 0.30; dom.lblBlRegionRipple.textContent = `${AppState.blRegionRipple.toFixed(2)}%`; reapplyLastLiveOp('bl_region', true); });
      dom.rngBlRegionRipple.addEventListener('change', () => { reapplyLastLiveOp('bl_region', false); });
      dom.rngBlRegionFeather.addEventListener('input', () => { AppState.blRegionFeather = Number(dom.rngBlRegionFeather.value) || 0; dom.lblBlRegionFeather.textContent = String(AppState.blRegionFeather); if (!reapplyLastLiveOp('bl_region', true) && !reapplyLastLiveOp('move_compress', true)) renderPlot(); });
      dom.rngBlRegionFeather.addEventListener('change', () => { if (!reapplyLastLiveOp('bl_region', false)) reapplyLastLiveOp('move_compress', false); });
      dom.selBlRegionDensify.addEventListener('change', () => { AppState.blRegionDensify = Number(dom.selBlRegionDensify.value) || 1; if (!reapplyLastLiveOp('bl_region', false)) reapplyLastLiveOp('move_compress', false); });
      dom.btnBlClearZones.addEventListener('click', () => { AppState.blZones = []; renderBlZoneList(); renderPlot(); });
      dom.btnApplyBaseline.addEventListener('click', () => {
        if (Number.isNaN(AppState.blTargetY)) { alert('请先输入或吸取目标基线 Y 值。'); return; }
        const idxs = getSelectedSeriesIndices(AppState.blScope);
        if (idxs.length === 0) return;
        pushHistoryBatch(`基线调平 (${idxs.length}条曲线, 强度${AppState.blStrength}%)`, idxs);
        for (const i of idxs) {
          const ser = AppState.series[i];
          ser.curY = computeBaselineLeveling(ser.curX, ser.curY, AppState.blZones, AppState.blTargetY, AppState.blModel, AppState.blStrength, AppState.blProtect, AppState.blFeather);
        }
        setStatus(`已完成 ${idxs.length} 条曲线的基线调平（目标 Y=${formatScientificNice(AppState.blTargetY)}，贴合强度 ${AppState.blStrength}%，已保留各自微起伏）。`);
        refreshAll();
      });

      // 误差仿真测试 (v4.5 / v5.1 支持多曲线同时选择 / v5.9.1 支持全不选与单击仅选当前)
      function renderSimSourceList(allowEmpty = false) {
        if (!dom.simSourceList) return;
        const realSeries = AppState.series.filter(ser => !ser.isSimulated);
        const validIds = new Set(realSeries.map(ser => ser.id));
        for (const id of Array.from(AppState.simSelectedIds)) if (!validIds.has(id)) AppState.simSelectedIds.delete(id);
        if (!allowEmpty && !AppState.simUserCleared && AppState.simSelectedIds.size === 0 && realSeries.length > 0) {
          const act = getActiveSeries();
          AppState.simSelectedIds.add((act && !act.isSimulated) ? act.id : realSeries[0].id);
        }
        dom.simSourceList.innerHTML = '';
        if (realSeries.length === 0) {
          dom.simSourceList.innerHTML = '<div style="font-size:11px;color:#94a3b8;padding:2px;">暂无可选基准曲线</div>';
          return;
        }
        realSeries.forEach((ser, rIdx) => {
          const checked = AppState.simSelectedIds.has(ser.id);
          const row = document.createElement('div');
          row.style.cssText = 'display:flex;align-items:center;gap:5px;font-size:11.5px;cursor:pointer;padding:1px 2px;border-radius:4px;user-select:none;';
          row.innerHTML = `<input type="checkbox" ${checked ? 'checked' : ''} data-sim-src="${ser.id}" style="cursor:pointer;" /><span style="width:8px;height:8px;border-radius:50%;background:${ser.color};flex-shrink:0;"></span><span data-sim-solo="${ser.id}" style="flex:1;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;" title="单击仅选「${ser.name}」，Ctrl+单击多选，Shift+单击连选">${ser.name}</span>`;
          row.querySelector('input').addEventListener('change', e => {
            AppState.simUserCleared = false;
            AppState.simLastAnchorIdx = rIdx;
            if (e.target.checked) AppState.simSelectedIds.add(ser.id);
            else { AppState.simSelectedIds.delete(ser.id); if (AppState.simSelectedIds.size === 0) AppState.simUserCleared = true; }
          });
          row.querySelector('[data-sim-solo]').addEventListener('click', e => {
            AppState.simUserCleared = false;
            const isCtrl = Boolean(e.ctrlKey || e.metaKey), isShift = Boolean(e.shiftKey);
            if (isShift && AppState.simLastAnchorIdx >= 0 && AppState.simLastAnchorIdx < realSeries.length) {
              const lo = Math.min(AppState.simLastAnchorIdx, rIdx), hi = Math.max(AppState.simLastAnchorIdx, rIdx);
              if (!isCtrl) AppState.simSelectedIds.clear();
              for (let i = lo; i <= hi; i++) AppState.simSelectedIds.add(realSeries[i].id);
            } else if (isCtrl) {
              if (AppState.simSelectedIds.has(ser.id)) {
                AppState.simSelectedIds.delete(ser.id);
                if (AppState.simSelectedIds.size === 0) AppState.simUserCleared = true;
              } else {
                AppState.simSelectedIds.add(ser.id);
              }
              AppState.simLastAnchorIdx = rIdx;
            } else {
              AppState.simSelectedIds.clear();
              AppState.simSelectedIds.add(ser.id);
              AppState.simLastAnchorIdx = rIdx;
            }
            renderSimSourceList(true);
          });
          dom.simSourceList.appendChild(row);
        });
      }
      window.renderSimSourceList = renderSimSourceList;
      dom.btnSimSelectAll.addEventListener('click', () => {
        AppState.simUserCleared = false;
        AppState.series.filter(ser => !ser.isSimulated).forEach(ser => AppState.simSelectedIds.add(ser.id));
        renderSimSourceList(true);
      });
      dom.btnSimSelectActive.addEventListener('click', () => {
        AppState.simUserCleared = true;
        AppState.simSelectedIds.clear();
        renderSimSourceList(true);
      });
      dom.numSimCount.addEventListener('change', () => { AppState.simCount = Math.max(1, Math.min(20, Math.round(Number(dom.numSimCount.value) || 3))); dom.numSimCount.value = String(AppState.simCount); });
      const parseSimPeakRsd = () => { const v = Number(dom.numSimPeakRsd.value); return Number.isFinite(v) ? Math.max(0, Math.min(100, v)) : 2.0; };
      const parseSimFwhmSpread = () => { const v = Number(dom.numSimFwhmSpread.value); return Number.isFinite(v) ? Math.max(0, Math.min(40, v)) : 8; };
      const parseSimSkewSpread = () => { const v = Number(dom.numSimSkewSpread.value); return Number.isFinite(v) ? Math.max(0, Math.min(45, v)) : 15; };
      const parseSimBaseSep = () => {
        const unit = dom.selSimBaseUnit ? dom.selSimBaseUnit.value : (AppState.simBaseUnit || 'pct');
        const v = Number(dom.numSimBaseNoise.value);
        if (!Number.isFinite(v)) return unit === 'pct' ? 0.8 : 5;
        return unit === 'pct' ? Math.max(0, Math.min(5, v)) : Math.max(0, Math.min(10000, v));
      };
      const parseSimBaseWave = () => { const v = Number(dom.numSimBaseWave && dom.numSimBaseWave.value); return Number.isFinite(v) ? Math.max(0, Math.min(100, v)) : 45; };
      const makeShuffledSlots = n => { const a = Array.from({ length: n }, (_, i) => i); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
      /** 分层互斥槽位抽样：将 [-maxAbs, +maxAbs] 切分为 count 个互不重叠区间并独立洗牌，确保同组平行样各条参数绝不相同 */
      const makeStratifiedValues = (count, maxAbs) => {
        if (count <= 0 || maxAbs <= 0) return new Array(Math.max(0, count)).fill(0);
        if (count === 1) {
          const sign = Math.random() < 0.5 ? -1 : 1;
          return [sign * maxAbs * (0.4 + Math.random() * 0.6)];
        }
        const slots = makeShuffledSlots(count);
        const step = (2 * maxAbs) / count;
        return slots.map(idx => {
          const center = -maxAbs + (idx + 0.5) * step;
          const jitter = (Math.random() * 2 - 1) * step * 0.28;
          return Math.max(-maxAbs, Math.min(maxAbs, center + jitter));
        });
      };
      const computeMedianRefSpan = list => {
        const spans = [];
        for (const s of list) {
          if (!s?.curY || s.curY.length < 3) continue;
          let mn = Infinity, mx = -Infinity;
          for (let i = 0; i < s.curY.length; i++) { const y = s.curY[i]; if (!Number.isNaN(y)) { if (y < mn) mn = y; if (y > mx) mx = y; } }
          if (mx > mn) spans.push(mx - mn);
        }
        if (spans.length === 0) return undefined;
        spans.sort((a, b) => a - b);
        return spans[Math.floor(spans.length / 2)];
      };
      /** 峰位微漂 × 峰强波动解耦抽样：
       *  - 峰强采用分层互斥槽位（同组有高有低、围绕原峰居中，均值不跑偏）；
       *  - 峰位禁止全部同向大幅漂移，且各条间距不过小；
       *  - 把基准曲线视为 (0,0) 一员，在多组候选中选「峰位-峰强」秩相关最弱的一组，打断「左高-中-右低」阶梯感。 */
      const makeDecorrelatedShiftAmp = (count, hasShift) => {
        const AMP_MAX = 1.7;
        if (count <= 0) return { shifts: [], amps: [] };
        const ampsBase = makeStratifiedValues(count, AMP_MAX);
        if (!hasShift) return { shifts: new Array(count).fill(0), amps: ampsBase };
        const rankOf = arr => {
          const idx = arr.map((v, i) => i).sort((a, b) => arr[a] - arr[b]);
          const r = new Array(arr.length);
          idx.forEach((id, k) => { r[id] = k; });
          return r;
        };
        const spearman = (a, b) => {
          const m = a.length; if (m < 3) return 0;
          const ra = rankOf(a), rb = rankOf(b);
          let d2 = 0; for (let i = 0; i < m; i++) d2 += (ra[i] - rb[i]) ** 2;
          return 1 - (6 * d2) / (m * (m * m - 1));
        };
        let best = null;
        for (let trial = 0; trial < 80; trial++) {
          const shifts = Array.from({ length: count }, () => (Math.random() * 2 - 1));
          const amps = makeStratifiedValues(count, AMP_MAX);
          const strong = shifts.filter(v => Math.abs(v) > 0.3);
          const allSameStrong = count >= 2 && strong.length === count && (strong.every(v => v > 0) || strong.every(v => v < 0));
          const sorted = [...shifts].sort((a, b) => a - b);
          let minGap = Infinity; for (let i = 1; i < sorted.length; i++) minGap = Math.min(minGap, sorted[i] - sorted[i - 1]);
          const meanAbs = shifts.reduce((s, v) => s + Math.abs(v), 0) / count;
          const rho = Math.abs(spearman([0, ...shifts], [0, ...amps]));
          const score = rho
            + (allSameStrong ? 2 : 0)
            + (count >= 2 && minGap < 0.5 / count ? 0.6 : 0)
            + (meanAbs < 0.25 ? 0.5 : 0);
          if (!best || score < best.score) best = { score, shifts, amps };
        }
        return { shifts: best.shifts, amps: best.amps };
      };
      dom.numSimPeakRsd.addEventListener('change', () => { AppState.simPeakRsd = parseSimPeakRsd(); dom.numSimPeakRsd.value = String(AppState.simPeakRsd); });
      dom.numSimShiftX.addEventListener('change', () => { AppState.simShiftX = Math.max(0, Number(dom.numSimShiftX.value) || 0); });
      dom.numSimFwhmSpread.addEventListener('change', () => { AppState.simFwhmSpread = parseSimFwhmSpread(); dom.numSimFwhmSpread.value = String(AppState.simFwhmSpread); });
      dom.numSimSkewSpread.addEventListener('change', () => { AppState.simSkewSpread = parseSimSkewSpread(); dom.numSimSkewSpread.value = String(AppState.simSkewSpread); });
      dom.numSimBaseNoise.addEventListener('change', () => { AppState.simBaseNoise = parseSimBaseSep(); dom.numSimBaseNoise.value = String(AppState.simBaseNoise); });
      if (dom.numSimBaseWave) dom.numSimBaseWave.addEventListener('change', () => { AppState.simBaseWave = parseSimBaseWave(); dom.numSimBaseWave.value = String(AppState.simBaseWave); });
      if (dom.selSimBaseUnit) {
        dom.selSimBaseUnit.addEventListener('change', () => {
          AppState.simBaseUnit = dom.selSimBaseUnit.value;
          if (AppState.simBaseUnit === 'pct' && AppState.simBaseNoise > 5) { AppState.simBaseNoise = 0.8; dom.numSimBaseNoise.value = '0.8'; }
          else if (AppState.simBaseUnit === 'nA' && AppState.simBaseNoise < 1) { AppState.simBaseNoise = 5; dom.numSimBaseNoise.value = '5'; }
        });
      }
      dom.btnSimClearZones.addEventListener('click', () => { AppState.simAutoTargetLabels = []; AppState.simZoneOverrides = {}; AppState.simZones = []; renderSimAutoTargetChips(); renderSimZoneList(); renderPlot(); saveUserPreferences(true); });
      if (dom.btnSimAutoAllEps) {
        dom.btnSimAutoAllEps.addEventListener('click', () => {
          const eps = Array.isArray(AppState.sigmaTargetEps) ? AppState.sigmaTargetEps : [];
          AppState.simAutoTargetLabels = eps.map((item, idx) => String(item.label || `目标${idx + 1}`).trim());
          syncAutoTargetSimZones(true);
          saveUserPreferences(true);
        });
      }
      if (dom.numSimEpHalfWidth) {
        dom.numSimEpHalfWidth.addEventListener('change', () => {
          const v = Number(dom.numSimEpHalfWidth.value);
          AppState.simAutoEpHalfWidth = Number.isFinite(v) ? Math.max(0.002, Math.min(0.5, v)) : 0.02;
          dom.numSimEpHalfWidth.value = String(AppState.simAutoEpHalfWidth);
          AppState.simZoneOverrides = {};
          if ((AppState.simAutoTargetLabels || []).length > 0) syncAutoTargetSimZones(true);
          saveUserPreferences(true);
        });
      }
      dom.btnRunSim.addEventListener('click', () => {
        const targets = AppState.series.filter(ser => !ser.isSimulated && AppState.simSelectedIds.has(ser.id));
        if (targets.length === 0) { alert('请至少勾选 1 条基准曲线生成平行数据。'); return; }
        const cnt = Math.max(1, Math.min(20, Math.round(Number(dom.numSimCount.value) || 3)));
        AppState.simCount = cnt; dom.numSimCount.value = String(cnt);
        const peakRsd = parseSimPeakRsd();
        const shiftX = Math.max(0, Number(dom.numSimShiftX.value) || 0);
        const fwhmSpread = parseSimFwhmSpread();
        const skewSpread = parseSimSkewSpread();
        const baseSep = parseSimBaseSep();
        const baseUnit = dom.selSimBaseUnit ? dom.selSimBaseUnit.value : (AppState.simBaseUnit || 'pct');
        const baseWave = parseSimBaseWave();
        const refSpan = computeMedianRefSpan(targets);
        const enabledEps = (AppState.sigmaTargetEps || []).filter(t => t && t.enabled && Number.isFinite(Number(t.ep))).map(t => Number(t.ep));
        let totalAdded = 0;
        for (const baseS of targets) {
          if (!baseS.curX || baseS.curX.length < 3) continue;
          const existingForBase = AppState.series.filter(ser => ser.isSimulated && (ser.simBaseId === baseS.id || ser.name.startsWith(`${baseS.name}[平行_`) || ser.name.startsWith(`${baseS.name}[模拟_`))).length;
          let gens = null;
          if (AppState.simZones.length === 0 && enabledEps.length >= 2) {
            gens = generateBoundedBlankBatch(baseS, cnt, baseSep, baseUnit, enabledEps, refSpan, baseWave);
          } else {
            const slots = makeShuffledSlots(cnt);
            const fwhmDeltas = makeStratifiedValues(cnt, fwhmSpread);
            const skewDeltas = makeStratifiedValues(cnt, skewSpread);
            const sa = makeDecorrelatedShiftAmp(cnt, shiftX > 0);
            gens = [];
            for (let k = 1; k <= cnt; k++) {
              gens.push(generateSyntheticCurveData(baseS.curX, baseS.curY, AppState.simZones, peakRsd, shiftX, baseSep, { baseUnit, baseWavePct: baseWave, fwhmDeltaPct: fwhmDeltas[k - 1], skewDeltaPct: skewDeltas[k - 1], shiftUnit: sa.shifts[k - 1], ampUnit: sa.amps[k - 1], slotIndex: slots[k - 1], slotCount: cnt, refSpan }));
            }
          }
          for (let k = 1; k <= cnt; k++) {
            const gen = gens[k - 1];
            const simIdx = existingForBase + k;
            AppState.series.push({
              id: `sim_${Date.now()}_${totalAdded}_${Math.random().toString(36).slice(2, 6)}`,
              name: `${baseS.name}[平行_${simIdx}]`,
              xCol: baseS.xCol, yCol: baseS.yCol,
              color: PALETTE[(AppState.series.length) % PALETTE.length],
              visible: true, isSimulated: true, simBaseId: baseS.id,
              origX: new Float64Array(gen.curX), origY: new Float64Array(gen.curY),
              curX: gen.curX, curY: gen.curY
            });
            totalAdded++;
          }
        }
        setStatus(AppState.simZones.length === 0
          ? `已生成 ${totalAdded} 条宽窗平稳空白 [平行] 曲线（带宽 ${baseSep}${baseUnit === 'pct' ? '%' : baseUnit}，各目标电位 σ 互异且同量级）。`
          : `已基于 ${targets.length} 条基准曲线共生成 ${totalAdded} 条 [平行] 曲线（每组 ${cnt} 条，同组半峰宽与左右拖尾互斥差异化）。`);
        refreshAll();
      });
      function findBaseSeriesForSim(simS) {
        if (!simS) return null;
        if (simS.simBaseId) {
          const byId = AppState.series.find(ser => ser.id === simS.simBaseId && !ser.isSimulated);
          if (byId) return byId;
        }
        const baseName = extractConditionNameFromSeries(simS.name);
        return AppState.series.find(ser => !ser.isSimulated && ser.name === baseName) || null;
      }
      /** 局部单峰无损替换引擎 (v6.13.0)：仅替换微扰区内的平行峰并做边界基线对齐 + C1 羽化衔接，区外其他峰 100% 锁死不动 */
      function blendSimulatedZonesIntoExisting(oldX, oldY, genX, genY, zones) {
        const outX = new Float64Array(oldX);
        const outY = new Float64Array(oldY);
        const n = oldX.length;
        if (n < 3 || !Array.isArray(zones) || zones.length === 0) return { curX: outX, curY: outY };
        const sampleGenY = (xv) => {
          const m = genX.length;
          if (m === 0) return NaN;
          const asc = genX[m - 1] >= genX[0];
          if (asc) {
            if (xv <= genX[0]) return genY[0];
            if (xv >= genX[m - 1]) return genY[m - 1];
            let lo = 0, hi = m - 1;
            while (hi - lo > 1) { const mid = (lo + hi) >> 1; if (genX[mid] <= xv) lo = mid; else hi = mid; }
            const dx = genX[hi] - genX[lo];
            return Math.abs(dx) < 1e-18 ? genY[lo] : (genY[lo] + (genY[hi] - genY[lo]) * ((xv - genX[lo]) / dx));
          } else {
            if (xv >= genX[0]) return genY[0];
            if (xv <= genX[m - 1]) return genY[m - 1];
            let lo = 0, hi = m - 1;
            while (hi - lo > 1) { const mid = (lo + hi) >> 1; if (genX[mid] >= xv) lo = mid; else hi = mid; }
            const dx = genX[hi] - genX[lo];
            return Math.abs(dx) < 1e-18 ? genY[lo] : (genY[lo] + (genY[hi] - genY[lo]) * ((xv - genX[lo]) / dx));
          }
        };
        for (const z of zones) {
          const zMin = Math.min(z.xMin, z.xMax), zMax = Math.max(z.xMin, z.xMax);
          let i0 = -1, i1 = -1;
          for (let i = 0; i < n; i++) {
            const x = oldX[i];
            if (x >= zMin && x <= zMax) { if (i0 < 0) i0 = i; i1 = i; }
          }
          if (i0 < 0 || i1 <= i0 + 1) continue;
          const gY0 = sampleGenY(oldX[i0]), gY1 = sampleGenY(oldX[i1]);
          if (!Number.isFinite(gY0) || !Number.isFinite(gY1)) continue;
          const dL = oldY[i0] - gY0, dR = oldY[i1] - gY1;
          const spanX = oldX[i1] - oldX[i0];
          const feather = 0.16;
          for (let i = i0; i <= i1; i++) {
            const t = Math.abs(spanX) > 1e-18 ? ((oldX[i] - oldX[i0]) / spanX) : ((i - i0) / (i1 - i0));
            const tc = Math.max(0, Math.min(1, t));
            let w = 1;
            if (tc < feather) { const s = tc / feather; w = s * s * (3 - 2 * s); }
            else if (tc > 1 - feather) { const s = (1 - tc) / feather; w = s * s * (3 - 2 * s); }
            const gy = sampleGenY(oldX[i]);
            if (!Number.isFinite(gy)) continue;
            const alignedY = gy + dL + (dR - dL) * tc;
            outY[i] = oldY[i] * (1 - w) + alignedY * w;
          }
        }
        return { curX: outX, curY: outY };
      }

      if (dom.chkSimZoneOnlyResim) {
        dom.chkSimZoneOnlyResim.addEventListener('change', () => {
          AppState.simZoneOnlyResim = dom.chkSimZoneOnlyResim.checked;
          if (typeof saveUserPreferences === 'function') saveUserPreferences(true);
        });
      }

      /** 防误覆盖保护 (v6.13.2)：只选部分目标峰区却未勾「锁死其他峰」时自动提示一键切入局部重算 */
      function resolveZoneOnlyForResim(hasExistingSim) {
        let zoneOnly = Boolean(dom.chkSimZoneOnlyResim && dom.chkSimZoneOnlyResim.checked);
        if (zoneOnly) {
          if (AppState.simZones.length === 0) {
            alert('已勾选「仅重算所选微扰峰区」，请先点选至少 1 个目标物标签或手动框选要重算的峰区。');
            return null;
          }
          return true;
        }
        if (hasExistingSim && AppState.simZones.length > 0) {
          const peakGroupCnt = new Set((AppState.peakStats || []).map(st => st.groupName || st.groupOrder).filter(Boolean)).size;
          const enabledEpCnt = (AppState.sigmaTargetEps || []).filter(t => t && t.enabled).length;
          const expectedTotal = Math.max(peakGroupCnt, enabledEpCnt, 2);
          if (AppState.simZones.length < expectedTotal) {
            const zNames = AppState.simZones.map(z => z.label || `${z.xMin.toFixed(2)}~${z.xMax.toFixed(2)}V`).join('、');
            const ok = confirm(
              `防误覆盖提醒：当前仅选中了 ${zNames}（${AppState.simZones.length} 个峰区），但未勾选「仅重算所选微扰峰区（锁死其他峰）」。\n\n` +
              `• 点击「确定」：自动勾选并仅重算所选峰区，其他目标物的峰与误差棒 100% 锁死不动（推荐）；\n` +
              `• 点击「取消」：仍按整条曲线覆盖重算（未选中的峰误差棒会被重置）。`
            );
            if (ok) {
              zoneOnly = true;
              AppState.simZoneOnlyResim = true;
              if (dom.chkSimZoneOnlyResim) dom.chkSimZoneOnlyResim.checked = true;
              if (typeof saveUserPreferences === 'function') saveUserPreferences(true);
            }
          }
        }
        return zoneOnly;
      }

      function resimulateSingleSeries(seriesIdx) {
        const simS = AppState.series[seriesIdx];
        if (!simS || !simS.isSimulated) return;
        const baseS = findBaseSeriesForSim(simS);
        if (!baseS) { alert(`未找到「${simS.name}」对应的原始基准曲线。`); return; }
        const zoneOnly = resolveZoneOnlyForResim(true);
        if (zoneOnly === null) return;
        const peakRsd = parseSimPeakRsd();
        const shiftX = Math.max(0, Number(dom.numSimShiftX.value) || 0);
        const fwhmSpread = parseSimFwhmSpread();
        const skewSpread = parseSimSkewSpread();
        const baseSep = parseSimBaseSep();
        const baseUnit = dom.selSimBaseUnit ? dom.selSimBaseUnit.value : (AppState.simBaseUnit || 'pct');
        const baseWave = parseSimBaseWave();
        const refSpan = computeMedianRefSpan(AppState.series.filter(ser => !ser.isSimulated));
        pushHistory(`${zoneOnly ? '局部单峰重算' : '原地重算'} ${simS.name}`, seriesIdx);
        const fwhmD = makeStratifiedValues(1, fwhmSpread)[0];
        const skewD = makeStratifiedValues(1, skewSpread)[0];
        const gen = generateSyntheticCurveData(baseS.curX, baseS.curY, AppState.simZones, peakRsd, shiftX, baseSep, { baseUnit, baseWavePct: baseWave, fwhmDeltaPct: fwhmD, skewDeltaPct: skewD, refSpan });
        if (zoneOnly) {
          const blended = blendSimulatedZonesIntoExisting(simS.curX, simS.curY, gen.curX, gen.curY, AppState.simZones);
          simS.curX = blended.curX; simS.curY = blended.curY;
        } else {
          simS.curX = gen.curX; simS.curY = gen.curY;
        }
        setStatus(zoneOnly
          ? `已局部重算「${simS.name}」所选 ${AppState.simZones.length} 个微扰峰区（区外其他峰 100% 锁死未动），相关统计与误差棒已同步更新。`
          : `已原地重算「${simS.name}」，并自动级联更新峰统计、σ、LOD 与误差棒。`);
        refreshAll();
      }
      window.resimulateSingleSeries = resimulateSingleSeries;
      dom.btnResimSelected.addEventListener('click', () => {
        const targets = AppState.series.filter(ser => !ser.isSimulated && AppState.simSelectedIds.has(ser.id));
        if (targets.length === 0) { alert('请至少勾选 1 条需要重算的基准曲线。'); return; }
        const hasExistingSim = targets.some(baseS => AppState.series.some(ser => ser.isSimulated && (ser.simBaseId === baseS.id || ser.name.startsWith(`${baseS.name}[平行_`) || ser.name.startsWith(`${baseS.name}[模拟_`))));
        const zoneOnly = resolveZoneOnlyForResim(hasExistingSim);
        if (zoneOnly === null) return;
        const cnt = Math.max(1, Math.min(20, Math.round(Number(dom.numSimCount.value) || 3)));
        const peakRsd = parseSimPeakRsd();
        const shiftX = Math.max(0, Number(dom.numSimShiftX.value) || 0);
        const fwhmSpread = parseSimFwhmSpread();
        const skewSpread = parseSimSkewSpread();
        const baseSep = parseSimBaseSep();
        const baseUnit = dom.selSimBaseUnit ? dom.selSimBaseUnit.value : (AppState.simBaseUnit || 'pct');
        const baseWave = parseSimBaseWave();
        const refSpan = computeMedianRefSpan(targets);
        const enabledEps = (AppState.sigmaTargetEps || []).filter(t => t && t.enabled && Number.isFinite(Number(t.ep))).map(t => Number(t.ep));

        const replaceIdxs = [];
        for (const baseS of targets) {
          AppState.series.forEach((ser, i) => {
            if (ser.isSimulated && (ser.simBaseId === baseS.id || ser.name.startsWith(`${baseS.name}[平行_`) || ser.name.startsWith(`${baseS.name}[模拟_`))) replaceIdxs.push({ idx: i, baseS });
          });
        }
        if (replaceIdxs.length > 0) pushHistoryBatch(`覆盖重算 ${replaceIdxs.length} 条 [平行] 曲线`, replaceIdxs.map(o => o.idx));

        let updatedCnt = 0, createdCnt = 0;
        for (const baseS of targets) {
          const matched = [];
          AppState.series.forEach((ser, i) => {
            if (ser.isSimulated && (ser.simBaseId === baseS.id || ser.name.startsWith(`${baseS.name}[平行_`) || ser.name.startsWith(`${baseS.name}[模拟_`))) matched.push(i);
          });
          if (matched.length > 0) {
            let gens;
            if (AppState.simZones.length === 0 && enabledEps.length >= 2) {
              gens = generateBoundedBlankBatch(baseS, matched.length, baseSep, baseUnit, enabledEps, refSpan, baseWave);
            } else {
              const slots = makeShuffledSlots(matched.length);
              const fwhmDeltas = makeStratifiedValues(matched.length, fwhmSpread);
              const skewDeltas = makeStratifiedValues(matched.length, skewSpread);
              const sa = makeDecorrelatedShiftAmp(matched.length, shiftX > 0);
              gens = matched.map((_, j) => generateSyntheticCurveData(baseS.curX, baseS.curY, AppState.simZones, peakRsd, shiftX, baseSep, { baseUnit, baseWavePct: baseWave, fwhmDeltaPct: fwhmDeltas[j], skewDeltaPct: skewDeltas[j], shiftUnit: sa.shifts[j], ampUnit: sa.amps[j], slotIndex: slots[j], slotCount: matched.length, refSpan }));
            }
            matched.forEach((idx, j) => {
              if (zoneOnly) {
                const blended = blendSimulatedZonesIntoExisting(AppState.series[idx].curX, AppState.series[idx].curY, gens[j].curX, gens[j].curY, AppState.simZones);
                AppState.series[idx].curX = blended.curX; AppState.series[idx].curY = blended.curY;
              } else {
                AppState.series[idx].curX = gens[j].curX; AppState.series[idx].curY = gens[j].curY;
              }
              AppState.series[idx].simBaseId = baseS.id;
              updatedCnt++;
            });
          } else {
            let gens;
            if (AppState.simZones.length === 0 && enabledEps.length >= 2) {
              gens = generateBoundedBlankBatch(baseS, cnt, baseSep, baseUnit, enabledEps, refSpan, baseWave);
            } else {
              const slots = makeShuffledSlots(cnt);
              const fwhmDeltas = makeStratifiedValues(cnt, fwhmSpread);
              const skewDeltas = makeStratifiedValues(cnt, skewSpread);
              const sa = makeDecorrelatedShiftAmp(cnt, shiftX > 0);
              gens = Array.from({ length: cnt }, (_, j) => generateSyntheticCurveData(baseS.curX, baseS.curY, AppState.simZones, peakRsd, shiftX, baseSep, { baseUnit, baseWavePct: baseWave, fwhmDeltaPct: fwhmDeltas[j], skewDeltaPct: skewDeltas[j], shiftUnit: sa.shifts[j], ampUnit: sa.amps[j], slotIndex: slots[j], slotCount: cnt, refSpan }));
            }
            for (let k = 1; k <= cnt; k++) {
              const gen = gens[k - 1];
              AppState.series.push({
                id: `sim_${Date.now()}_${createdCnt}_${Math.random().toString(36).slice(2, 6)}`,
                name: `${baseS.name}[平行_${k}]`,
                xCol: baseS.xCol, yCol: baseS.yCol,
                color: PALETTE[(AppState.series.length) % PALETTE.length],
                visible: true, isSimulated: true, simBaseId: baseS.id,
                origX: new Float64Array(gen.curX), origY: new Float64Array(gen.curY),
                curX: gen.curX, curY: gen.curY
              });
              createdCnt++;
            }
          }
        }
        setStatus(zoneOnly
          ? `已局部重算 ${updatedCnt} 条 [平行] 曲线的 ${AppState.simZones.length} 个所选微扰峰区（区外其他目标峰 100% 锁死未动），相关统计/误差棒/LOD 已同步更新。`
          : `已定向重算 ${updatedCnt} 条${createdCnt > 0 ? `、新增 ${createdCnt} 条` : ''} [平行] 曲线（其他曲线保持不变），下游峰统计/σ/LOD/误差棒已自动级联更新。`);
        refreshAll();
      });
      dom.btnClearSimSeries.addEventListener('click', () => {
        const before = AppState.series.length;
        AppState.series = AppState.series.filter(ser => !ser.isSimulated);
        const removed = before - AppState.series.length;
        if (removed === 0) { setStatus('当前数据集没有 [平行] 曲线。'); return; }
        if (AppState.activeSeriesIdx >= AppState.series.length) AppState.activeSeriesIdx = Math.max(0, AppState.series.length - 1);
        AppState.peakStats = AppState.peakStats.filter(st => st.seriesIdx < AppState.series.length);
        AppState.sigmaPoints = AppState.sigmaPoints.filter(p => p.seriesIdx < AppState.series.length);
        setStatus(`已清空 ${removed} 条 [平行] 曲线。`);
        refreshAll();
      });

      // 统计模式选项
      dom.chkStatAllVisible.addEventListener('change', () => { AppState.statAllVisible = dom.chkStatAllVisible.checked; });
      dom.chkShowPeakMarkers.addEventListener('change', () => { AppState.showPeakMarkers = dom.chkShowPeakMarkers.checked; renderPlot(); });
      dom.btnClearAllStats.addEventListener('click', () => { AppState.peakStats = []; AppState.peakGroupCounter = 1; AppState.editingStatUid = null; refreshAll(); });

      // 计算 σ 控件（含多目标电位宽窗批量提取）
      function renderSigmaTargetEpList() {
        if (!dom.sigmaTargetEpList) return;
        const list = Array.isArray(AppState.sigmaTargetEps) ? AppState.sigmaTargetEps : [];
        dom.sigmaTargetEpList.innerHTML = '';
        list.forEach((item, idx) => {
          const row = document.createElement('div');
          row.style.cssText = 'display:flex;align-items:center;gap:4px;font-size:11.5px;';
          row.innerHTML = `
            <input type="checkbox" ${item.enabled ? 'checked' : ''} style="cursor:pointer;" />
            <input type="text" value="${escapeHtml(item.label || '')}" style="width:54px;padding:1px 4px;font-size:11px;border:1px solid #cbd5e1;border-radius:4px;" title="目标物名称" />
            <input type="number" step="0.01" value="${Number.isFinite(Number(item.ep)) ? Number(item.ep) : 0}" style="flex:1;min-width:52px;padding:1px 4px;font-size:11px;border:1px solid #cbd5e1;border-radius:4px;" title="目标溶出/氧化电位 (V)" />
            <button class="btn btn-xs btn-danger" style="padding:1px 5px;">×</button>
          `;
          const [chk, inpName, inpEp, btnDel] = row.children;
          chk.addEventListener('change', () => { item.enabled = chk.checked; renderPlot(); });
          inpName.addEventListener('change', () => { item.label = inpName.value.trim() || `目标${idx + 1}`; if (window.syncAutoTargetSimZones) window.syncAutoTargetSimZones(false); renderPlot(); });
          inpEp.addEventListener('change', () => { const v = Number(inpEp.value); if (Number.isFinite(v)) item.ep = v; if (window.syncAutoTargetSimZones) window.syncAutoTargetSimZones(false); renderPlot(); });
          btnDel.addEventListener('click', () => { AppState.sigmaTargetEps.splice(idx, 1); renderSigmaTargetEpList(); if (window.syncAutoTargetSimZones) window.syncAutoTargetSimZones(false); renderPlot(); });
          dom.sigmaTargetEpList.appendChild(row);
        });
        if (window.renderSimAutoTargetChips) window.renderSimAutoTargetChips();
      }
      function updateSigmaMultiUI() {
        const isMulti = AppState.sigmaPickMode === 'multi_ep';
        if (dom.sigmaMultiEpWrap) dom.sigmaMultiEpWrap.style.display = isMulti ? '' : 'none';
        if (isMulti) renderSigmaTargetEpList();
        if (dom.btnSaveAllMultiSigma) dom.btnSaveAllMultiSigma.disabled = !(Array.isArray(AppState.sigmaMultiResults) && AppState.sigmaMultiResults.length > 0);
      }
      window.updateSigmaMultiUI = updateSigmaMultiUI;
      dom.selSigmaPickMode.addEventListener('change', () => {
        AppState.sigmaPickMode = dom.selSigmaPickMode.value;
        updateSigmaMultiUI();
        renderPlot();
        if (AppState.rightTab === 'sigma') renderDataTable();
      });
      if (dom.btnAddSigmaTargetEp) {
        dom.btnAddSigmaTargetEp.addEventListener('click', () => {
          const name = prompt('请输入新增目标检测物名称（如 Zn2+ / 4-NP / BPA）：', '4-NP');
          if (!name || !name.trim()) return;
          const epStr = prompt(`请输入「${name.trim()}」的目标电位 (V)：`, '0.85');
          const ep = Number(epStr);
          if (!Number.isFinite(ep)) { alert('请输入有效的电位数字。'); return; }
          AppState.sigmaTargetEps.push({ enabled: true, label: name.trim(), analyte: name.trim(), ep });
          renderSigmaTargetEpList(); renderPlot();
        });
      }
      if (dom.btnSyncEpFromProject) {
        dom.btnSyncEpFromProject.addEventListener('click', () => {
          saveActiveDatasetState();
          const matchRules = [
            { key: 'Cd2+', re: /(^|[^a-z])cd([^a-z]|$)/i },
            { key: 'Pb2+', re: /(^|[^a-z])pb([^a-z]|$)/i },
            { key: 'Cu2+', re: /(^|[^a-z])cu([^a-z]|$)/i },
            { key: 'Hg2+', re: /(^|[^a-z])hg([^a-z]|$)/i },
            { key: 'RhB',  re: /rhb/i },
            { key: 'Zn2+', re: /(^|[^a-z])zn([^a-z]|$)/i },
            { key: 'As3+', re: /(^|[^a-z])as([^a-z]|$)/i },
            { key: 'Cr6+', re: /(^|[^a-z])cr([^a-z]|$)/i },
            { key: '4-NP', re: /4-?np/i },
            { key: 'BPA',  re: /bpa/i }
          ];
          const bucket = new Map();
          for (const ds of AppState.datasets) {
            const stats = ds?.state?.peakStats || [];
            if (!stats.length) continue;
            const hit = matchRules.find(r => r.re.test(ds.name || ''));
            if (!hit) continue;
            for (const st of stats) {
              if (Number.isFinite(st.xVal)) {
                if (!bucket.has(hit.key)) bucket.set(hit.key, []);
                bucket.get(hit.key).push(st.xVal);
              }
            }
          }
          let updated = 0;
          for (const item of AppState.sigmaTargetEps) {
            const arr = bucket.get(item.analyte) || bucket.get(item.label);
            if (arr && arr.length > 0) {
              const avg = arr.reduce((a, b) => a + b, 0) / arr.length;
              item.ep = Number(avg.toFixed(4));
              updated++;
            }
          }
          renderSigmaTargetEpList(); renderPlot();
          setStatus(updated > 0 ? `已从工程其他数据集的峰统计中同步更新 ${updated} 个目标物的实测平均电位 Ep。` : '未在其他数据集中检测到匹配目标物的已寻峰记录。');
        });
      }
      if (dom.btnExtractMultiSigma) {
        dom.btnExtractMultiSigma.addEventListener('click', () => {
          const vis = AppState.series.filter(s => s.visible && s.curX && s.curX.length >= 2);
          if (vis.length < 2) { alert('需要至少 2 条可见空白平行曲线才能计算标准偏差 σ。'); return; }
          const results = [];
          for (const item of AppState.sigmaTargetEps) {
            if (!item || !item.enabled || !Number.isFinite(Number(item.ep))) continue;
            const ep = Number(item.ep);
            const vals = [];
            for (const s of vis) {
              const yv = interpolateYAtX(s.curX, s.curY, ep);
              if (Number.isFinite(yv)) vals.push(yv);
            }
            const st = computeSampleStats(vals);
            if (st && st.n >= 2) {
              results.push({ label: item.label, analyte: item.analyte || item.label, ep, n: st.n, mean: st.mean, sigma: st.sigma, rsdPct: st.rsd, values: vals });
            }
          }
          AppState.sigmaMultiResults = results;
          updateSigmaMultiUI();
          switchRightTab('sigma');
          renderPlot();
          setStatus(results.length > 0 ? `已完成 ${results.length} 个目标电位的精确插值 σ 批量计算（每个电位 N=${vis.length} 条空白曲线）。` : '所有目标电位均超出当前曲线的电位范围，请检查电位清单。');
        });
      }
      if (dom.btnSaveAllMultiSigma) {
        dom.btnSaveAllMultiSigma.addEventListener('click', () => {
          const resList = AppState.sigmaMultiResults || [];
          if (resList.length === 0) return;
          const dsObj = AppState.datasets.find(d => d.id === AppState.activeDatasetId);
          const dsPrefix = (dsObj && dsObj.name ? dsObj.name : '空白').replace(/\s+/g, '');
          let savedCnt = 0;
          for (const r of resList) {
            const name = `${dsPrefix}_${r.label}(@${r.ep >= 0 ? '+' : ''}${Number(r.ep).toFixed(2)}V)`;
            const existIdx = AppState.savedSigmas.findIndex(x => x.name === name);
            const rec = {
              id: existIdx >= 0 ? AppState.savedSigmas[existIdx].id : `sig_${Date.now()}_${savedCnt}_${Math.random().toString(36).slice(2, 5)}`,
              name, sigma: r.sigma, mean: r.mean, n: r.n, unit: AppState.sigmaUnit,
              analyte: r.analyte, targetX: r.ep, datasetId: AppState.activeDatasetId,
              createdAt: new Date().toLocaleString()
            };
            if (existIdx >= 0) AppState.savedSigmas[existIdx] = rec;
            else AppState.savedSigmas.unshift(rec);
            savedCnt++;
          }
          persistSavedSigmas();
          refreshAll();
          setStatus(`已将 ${savedCnt} 个目标电位的 σ 批量存入 σ 库并触发云同步，可在各目标 LOD 面板直接调用。`);
        });
      }
      dom.txtSigmaUnit.addEventListener('input', () => { AppState.sigmaUnit = dom.txtSigmaUnit.value.trim() || 'A'; renderSigmaPanelAndLibrary(); if (AppState.rightTab === 'sigma') renderDataTable(); });
      dom.btnClearSigmaPts.addEventListener('click', () => {
        AppState.sigmaPoints = [];
        AppState.sigmaMultiResults = [];
        updateSigmaMultiUI();
        refreshAll();
        setStatus('已清空当前空白取样点与多目标电位 σ 汇总结果。');
      });
      dom.btnSaveSigma.addEventListener('click', () => {
        const stats = computeSampleStats(AppState.sigmaPoints.map(p => p.yVal)); if (!stats || stats.n < 2) return;
        const defaultName = `空白σ_${new Date().toISOString().slice(5, 10).replace('-', '')}`;
        const name = prompt(`请输入该空白标准偏差 σ (${formatScientificNice(stats.sigma)} ${AppState.sigmaUnit}, N=${stats.n}) 的名称：`, defaultName);
        if (!name || !name.trim()) return;
        const id = `sig_${Date.now()}`;
        AppState.savedSigmas.unshift({ id, name: name.trim(), sigma: stats.sigma, mean: stats.mean, n: stats.n, unit: AppState.sigmaUnit, createdAt: new Date().toLocaleString() });
        persistSavedSigmas();
        AppState.lodSelectedSigmaId = id; AppState.lodManualSigma = stats.sigma; dom.numLodManualSigma.value = stats.sigma;
        setStatus(`已保存 σ「${name.trim()}」到本地，下次打开可直接调用。`);
        refreshAll();
      });
      dom.btnExportSigmaJson.addEventListener('click', () => {
        triggerDownload(new Blob([JSON.stringify(AppState.savedSigmas, null, 2)], { type: 'application/json' }), 'WK-DataProc_sigma_library.json', '已导出 σ 保存库 JSON 备份。');
      });
      const btnClearSigmaLib = document.getElementById('btnClearSigmaLib');
      if (btnClearSigmaLib) {
        btnClearSigmaLib.addEventListener('click', () => {
          if (AppState.savedSigmas.length === 0) { setStatus('已保存 σ 库本来就是空的。'); return; }
          if (!confirm(`确定清空全部 ${AppState.savedSigmas.length} 条已保存 σ 记录并同步清空云端残留吗？`)) return;
          AppState.savedSigmas = [];
          AppState.lodSelectedSigmaId = '';
          persistSavedSigmas(true);
          renderSigmaPanelAndLibrary();
          recomputeLodFit();
          if (AppState.rightTab === 'sigma') renderDataTable();
          setStatus('已清空 σ 保存库，并正在同步覆盖云端记录。');
        });
      }
      dom.btnImportSigmaJson.addEventListener('click', () => dom.sigmaJsonInput.click());
      dom.sigmaJsonInput.addEventListener('change', e => {
        const f = e.target.files[0]; if (!f) return;
        const r = new FileReader();
        r.onload = ev => {
          try {
            const arr = JSON.parse(String(ev.target.result || '[]'));
            if (!Array.isArray(arr)) throw new Error();
            const existingIds = new Set(AppState.savedSigmas.map(x => x.id));
            arr.forEach(item => { if (item && item.name && Number.isFinite(item.sigma) && !existingIds.has(item.id)) AppState.savedSigmas.push(item); });
            persistSavedSigmas(); refreshAll(); setStatus('已导入 σ 保存库。');
          } catch { alert('JSON 文件格式无效。'); }
        };
        r.readAsText(f, 'utf-8'); dom.sigmaJsonInput.value = '';
      });

      // LOD 控件（v6.0：与误差棒双向联动；v6.12.0：支持多目标物分组独立校准曲线）
      function importLodFromErrBarRows(switchToLod = true) {
        if (!AppState.errBarRows || AppState.errBarRows.length === 0) {
          alert('误差棒表为空，请先在「误差棒计算」导入平行峰值，或直接点「从峰统计导入」。');
          return;
        }
        const k = Number(AppState.errBarScale) || 1;
        const rows = AppState.errBarRows.map(er => {
          const stObj = computeSampleStats(er.values.map(v => v * k));
          const info = inferGroupAndCondFromRow(er);
          const guessC = Number.isFinite(info.concNum) ? info.concNum : parseConcNumber(er.label);
          const mean = stObj ? stObj.mean : NaN;
          const sd = (stObj && stObj.n >= 2) ? stObj.sigma : NaN;
          return {
            uid: AppState.lodUidCounter++, enabled: true, conc: guessC,
            group: info.group || '', condLabel: info.cond || er.label,
            yVal: mean, yStr: Number.isFinite(mean) ? formatScientificNice(mean) : '',
            sd, n: stObj ? stObj.n : 0, errBarUid: er.uid,
            source: `误差棒-${er.label}(n=${stObj ? stObj.n : 0})`
          };
        });
        const gOrder = [];
        for (const r of rows) if (!gOrder.includes(r.group)) gOrder.push(r.group);
        rows.sort((a, b) => {
          const ga = gOrder.indexOf(a.group), gb = gOrder.indexOf(b.group);
          if (ga !== gb) return ga - gb;
          if (Number.isFinite(a.conc) && Number.isFinite(b.conc)) return a.conc - b.conc;
          return 0;
        });
        AppState.lodRows = rows;
        AppState.activeCalcGroup = 'ALL';
        if (switchToLod) { setWorkGroup('calc'); setMode('calc_lod'); switchRightTab('lod'); }
        recomputeLodFit();
        const gCnt = getDistinctCalcGroups('lod').length;
        setStatus(gCnt >= 2
          ? `已从误差棒表按 ${gCnt} 个目标物分组导入 ${AppState.lodRows.length} 组 Mean ± SD，画布已同框绘制各自独立的线性校准曲线。`
          : `已从误差棒表导入 ${AppState.lodRows.length} 组 Mean ± SD 并建立自动联动，画布已绘制带误差棒线性拟合图。`);
        refreshAll();
      }
      dom.btnImportLodFromErrBar.addEventListener('click', () => importLodFromErrBarRows(false));
      dom.btnSendErrBarToLod.addEventListener('click', () => importLodFromErrBarRows(true));
      dom.btnImportFromStats.addEventListener('click', () => {
        const sorted = getSortedPeakStats();
        if (sorted.length === 0) { alert('峰统计表为空，请先在「统计模式」中框选统计各条曲线的峰。'); return; }
        const distinctPeakGroups = new Set(sorted.map(st => st.groupName || `峰${st.groupOrder}`));
        const multiPeakGroup = distinctPeakGroups.size > 1;
        const groups = new Map();
        for (const st of sorted) {
          const s = AppState.series[st.seriesIdx], sName = s ? s.name : '';
          const cond = s ? extractConditionNameFromSeries(sName) : (st.groupName || `峰${st.groupOrder}`);
          const pGroup = st.groupName || `峰${st.groupOrder}`;
          const key = multiPeakGroup ? `${pGroup}__${cond}` : cond;
          if (!groups.has(key)) groups.set(key, { vals: [], uids: [], group: pGroup, cond, concNum: parseConcNumber(cond), label: multiPeakGroup ? `${cond} (${pGroup})` : cond });
          groups.get(key).vals.push(st.yVal);
          groups.get(key).uids.push(st.uid);
        }
        const hasReplicates = Array.from(groups.values()).some(g => g.vals.length >= 2);
        if (hasReplicates) {
          const gOrder = Array.from(distinctPeakGroups);
          const entries = Array.from(groups.values()).sort((a, b) => {
            const ga = gOrder.indexOf(a.group), gb = gOrder.indexOf(b.group);
            if (ga !== gb) return ga - gb;
            if (Number.isFinite(a.concNum) && Number.isFinite(b.concNum)) return a.concNum - b.concNum;
            return 0;
          });
          AppState.errBarRows = entries.map(g => ({
            uid: AppState.errBarUidCounter++, label: g.label, group: g.group, condLabel: g.cond, concNum: g.concNum,
            values: g.vals, statUids: g.uids, source: '峰统计自动归类'
          }));
          importLodFromErrBarRows(false);
          switchRightTab('lod');
        } else {
          const gOrder = Array.from(distinctPeakGroups);
          const rows = sorted.map(st => {
            const s = AppState.series[st.seriesIdx], sName = s ? s.name : '';
            const cond = s ? extractConditionNameFromSeries(sName) : sName;
            const guessC = parseConcNumber(cond);
            return { uid: AppState.lodUidCounter++, enabled: true, conc: guessC, group: st.groupName || `峰${st.groupOrder}`, condLabel: cond, yVal: st.yVal, yStr: st.yStr, sd: NaN, statUid: st.uid, source: `${st.groupName}-${sName}` };
          });
          rows.sort((a, b) => {
            const ga = gOrder.indexOf(a.group), gb = gOrder.indexOf(b.group);
            if (ga !== gb) return ga - gb;
            if (Number.isFinite(a.conc) && Number.isFinite(b.conc)) return a.conc - b.conc;
            return 0;
          });
          AppState.lodRows = rows;
          AppState.activeCalcGroup = 'ALL';
          switchRightTab('lod'); setStatus(`已从峰统计表导入 ${AppState.lodRows.length} 条峰值数据，请核对/填写浓度 C。`); refreshAll();
        }
      });
      dom.btnPasteLodData.addEventListener('click', () => {
        AppState.pasteTarget = 'lod';
        dom.pasteModalTitle.textContent = '粘贴 LOD 校准数据（2列 C,Y 或 3列 C,Mean,SD）';
        dom.pasteModalHint.textContent = '每行 2 列（浓度 C, 响应 Y）或 3 列（浓度 C, Mean, SD），支持 Tab / 逗号 / 空格分隔。';
        dom.rowPasteOverwrite.style.display = 'none';
        dom.pasteTextarea.value = ''; dom.pasteModal.classList.add('open'); dom.pasteTextarea.focus();
      });
      dom.selLodSigma.addEventListener('change', () => {
        const id = dom.selLodSigma.value; AppState.lodSelectedSigmaId = id;
        const found = AppState.savedSigmas.find(x => x.id === id);
        if (found) { AppState.lodManualSigma = found.sigma; dom.numLodManualSigma.value = found.sigma; }
        recomputeLodFit(); renderPlot(); if (AppState.rightTab === 'lod') renderDataTable();
      });
      dom.numLodManualSigma.addEventListener('input', () => {
        const v = Number(dom.numLodManualSigma.value); AppState.lodManualSigma = Number.isNaN(v) ? NaN : v;
        recomputeLodFit(); renderPlot(); if (AppState.rightTab === 'lod') renderDataTable();
      });
      dom.selLodFactor.addEventListener('change', () => { AppState.lodFactor = Number(dom.selLodFactor.value) || 3; recomputeLodFit(); renderPlot(); if (AppState.rightTab === 'lod') renderDataTable(); });
      dom.txtConcUnit.addEventListener('input', () => { AppState.lodConcUnit = dom.txtConcUnit.value.trim() || 'μM'; renderLodLiveCard(); renderPlot(); if (AppState.rightTab === 'lod') renderDataTable(); });
      const applyLodPiecewiseMode = (isPiecewise) => {
        AppState.lodPiecewise = Boolean(isPiecewise);
        if (dom.lodFitModeBtns) dom.lodFitModeBtns.forEach(b => b.classList.toggle('active', b.dataset.lodFitMode === (AppState.lodPiecewise ? 'piecewise' : 'single')));
        if (dom.lodSplitConcWrap) dom.lodSplitConcWrap.style.display = AppState.lodPiecewise ? '' : 'none';
        recomputeLodFit(); renderPlot(); if (AppState.rightTab === 'lod') renderDataTable();
      };
      if (dom.lodFitModeBtns) dom.lodFitModeBtns.forEach(btn => btn.addEventListener('click', () => applyLodPiecewiseMode(btn.dataset.lodFitMode === 'piecewise')));
      if (dom.btnSplitTogglePiecewise) dom.btnSplitTogglePiecewise.addEventListener('click', () => applyLodPiecewiseMode(!AppState.lodPiecewise));
      if (dom.selLodSplitConc) dom.selLodSplitConc.addEventListener('change', () => {
        const v = dom.selLodSplitConc.value;
        AppState.lodSplitConc = v === 'auto' ? NaN : Number(v);
        recomputeLodFit(); renderPlot(); if (AppState.rightTab === 'lod') renderDataTable();
      });

      // 跨数据集绑定空白 σ 源 + 双拖动模式 + 文献对标库管理 (v6.4)
      if (dom.chkBindLiveSigma) {
        dom.chkBindLiveSigma.addEventListener('change', () => {
          AppState.liveSigmaDatasetId = dom.chkBindLiveSigma.checked ? AppState.activeDatasetId : '';
          if (AppState.liveSigmaDatasetId) {
            syncLiveSigmaFromBoundDataset();
            recomputeLodFit(); renderPlot();
            setStatus('已将当前数据集绑定为 LOD 实时 σ 源：后续调整空白曲线或空白点时，LOD 与文献对标分级将自动实时更新。');
          } else {
            setStatus('已取消绑定实时 σ 源。');
          }
        });
      }
      if (dom.lodDragModeBtns) {
        dom.lodDragModeBtns.forEach(btn => btn.addEventListener('click', () => {
          AppState.lodDragMode = btn.dataset.lodDragMode || 'single';
          dom.lodDragModeBtns.forEach(b => b.classList.toggle('btn-primary', b.dataset.lodDragMode === AppState.lodDragMode));
          setStatus(AppState.lodDragMode === 'lock_r2'
            ? '已切换为「保 R² 调斜率」：按住右图任意浓度紫点上下拖，所有浓度曲线同步等比拉伸，R² 严格不变、LOD 实时下降。'
            : '已切换为「单点微调」：按住右图单个紫点上下拖仅调整该浓度曲线（用于修正 R²）。');
        }));
      }
      if (dom.selLodAnalyte) {
        dom.selLodAnalyte.addEventListener('change', () => {
          AppState.lodAnalyte = dom.selLodAnalyte.value;
          renderLodBenchmarkUI();
        });
      }
      if (dom.selLodTargetGrade) {
        dom.selLodTargetGrade.addEventListener('change', () => {
          AppState.lodTargetGrade = dom.selLodTargetGrade.value;
          renderLodBenchmarkUI();
        });
      }
      if (dom.rngSigmaPreview) {
        dom.rngSigmaPreview.addEventListener('input', () => {
          AppState.sigmaPreviewMul = Number(dom.rngSigmaPreview.value) || 1.0;
          if (dom.lblSigmaPreview) dom.lblSigmaPreview.textContent = `${AppState.sigmaPreviewMul.toFixed(2)}×`;
          recomputeLodFit(); renderPlot();
        });
      }
      if (dom.btnApplySigmaToBlank) {
        dom.btnApplySigmaToBlank.addEventListener('click', () => {
          const mul = Number(AppState.sigmaPreviewMul) || 1.0;
          if (Math.abs(mul - 1.0) < 1e-3) { alert('请先拖动上方「临时 σ 预演倍率」滑块到期望倍率（非 1.00×）后再应用。'); return; }
          const scope = dom.selReverseSigmaScope ? dom.selReverseSigmaScope.value : 'local';
          // 1) 定位关联空白电极：优先当前选中已存σ → 已绑定实时空白源 → 当前活动子项目电极 → 工程内首个空白数据集
          const selSig = AppState.savedSigmas.find(x => x.id === AppState.lodSelectedSigmaId);
          const curDs = AppState.datasets.find(d => d.id === AppState.activeDatasetId);
          let elecRaw = '';
          if (selSig && selSig.name) elecRaw = extractElectrodeInfo(selSig.name).display;
          if (!elecRaw && AppState.liveSigmaDatasetId) {
            const liveDs = AppState.datasets.find(d => d.id === AppState.liveSigmaDatasetId);
            if (liveDs) elecRaw = getBlankRunMeta(liveDs).electrodeDisplay;
          }
          if (!elecRaw && curDs) {
            elecRaw = (curDs.meta && curDs.meta.boundElectrode) || extractElectrodeInfo(curDs.name || '').display;
          }
          let found = elecRaw ? findSourceBlankDatasetForElectrode(elecRaw) : { activeDs: null };
          if (!found.activeDs) {
            const firstBlank = AppState.datasets.find(d => isBlankDataset(d));
            if (firstBlank) {
              elecRaw = getBlankRunMeta(firstBlank).electrodeDisplay;
              found = findSourceBlankDatasetForElectrode(elecRaw);
            }
          }
          if (!found.activeDs) {
            alert('当前工程未找到关联的空白数据集：请先打开包含对应空白子项目的 .wkdp 工程后再执行调优。');
            return;
          }

          const anCanon = normalizeAnalyteCanonical(AppState.lodAnalyte || 'Pb2+');
          let targetEp = (selSig && Number.isFinite(Number(selSig.targetX))) ? Number(selSig.targetX) : getDefaultEpForAnalyte(anCanon.key);
          const nextDesc = found.sessionDs
            ? `复用本次会话已建的空白实验「${found.sessionDs.name}」`
            : `保留原空白不变，克隆并列新建「${getBlankRunMeta(found.activeDs).baseName}_第${found.runs.reduce((m, r) => Math.max(m, r.runNo), 1) + 1}次」`;
          if (!confirm(`确定按 ${mul.toFixed(2)}× 同步调优 ${canonicalizeElectrodeDisplay(elecRaw)} (${anCanon.label}) 的空白曲线吗？\n• 空白实验处理：${nextDesc}\n• 联动刷新：σ 库 + 当前工程相关子项目 + 全局 LOD 库跨大项目同电极记录`)) return;

          const res = applyBlankTuningBatch([{
            electrodeRaw: elecRaw,
            electrodeDisp: canonicalizeElectrodeDisplay(elecRaw),
            electrodeKey: getElectrodeCanonicalKey(elecRaw),
            analyteKey: anCanon.key,
            analyteLabel: anCanon.label,
            targetEp,
            mul
          }], scope);

          if (!res.appliedRuns || res.appliedRuns.length === 0) {
            alert('空白数据集可见曲线不足 2 条，无法缩放离散度。');
            return;
          }
          AppState.sigmaPreviewMul = 1.0;
          if (dom.rngSigmaPreview) dom.rngSigmaPreview.value = '1.0';
          if (dom.lblSigmaPreview) dom.lblSigmaPreview.textContent = '1.00×';
          recomputeLodFit();
          refreshAll();
          const runInfo = res.appliedRuns[0];
          const newSigObj = runInfo.computedMap ? runInfo.computedMap.get(anCanon.key) : null;
          const scopeTxt = (scope === 'local' && Number.isFinite(targetEp)) ? `局部电位 ${targetEp >= 0 ? '+' : ''}${targetEp}V ±0.08V` : '整条空白曲线';
          setStatus(`已保留原空白不变，在「${runInfo.blankDsName}」完成 ${mul.toFixed(2)}× 调优（${scopeTxt}${newSigObj ? `，新 σ = ${formatScientificNice(newSigObj.sigma)}` : ''}），并联动刷新 ${runInfo.updatedLods} 条跨项目 LOD 记录。`);
        });
      }

      function renderBenchModalTable() {
        if (!dom.benchTableWrap || !dom.selBenchModalAnalyte) return;
        const ak = dom.selBenchModalAnalyte.value || AppState.lodAnalyte;
        const meta = ANALYTE_META[ak] || ANALYTE_META['Pb2+'];
        const whoNm = getAnalyteWhoNm(ak);
        const fit = AppState.lodFitResult;
        const selfNm = (ak === AppState.lodAnalyte && fit && Number.isFinite(fit.lod)) ? convertConcToNm(fit.lod, AppState.lodConcUnit, ak) : NaN;
        const rows = AppState.lodBenchmarks
          .filter(b => b.analyte === ak)
          .map(b => ({ ...b, lodNm: convertConcToNm(Number(b.lodVal), b.unit, ak) }))
          .sort((a, b) => (a.lodNm || Infinity) - (b.lodNm || Infinity));
        if (dom.benchModalCount) dom.benchModalCount.textContent = `${rows.length} 条文献 · 权威限值: ${meta.whoLabel} (≈ ${formatNmNice(whoNm)})`;
        const allDisplay = [...rows];
        if (Number.isFinite(selfNm) && selfNm > 0) {
          const enabledCs = AppState.lodRows.filter(r => r.enabled && Number.isFinite(r.conc)).map(r => r.conc);
          const rangeStr = enabledCs.length >= 2 ? `${Math.min(...enabledCs)}–${Math.max(...enabledCs)} ${AppState.lodConcUnit}` : '--';
          allDisplay.push({ id: '__self__', isSelf: true, material: 'This work (当前拟合)', method: 'SWASV', linearRange: rangeStr, lodVal: Number(fit.lod.toPrecision(4)), unit: AppState.lodConcUnit, lodNm: selfNm, source: `R²=${fit.r2.toFixed(4)}` });
          allDisplay.sort((a, b) => (a.lodNm || Infinity) - (b.lodNm || Infinity));
        }
        if (allDisplay.length === 0) {
          dom.benchTableWrap.innerHTML = '<div style="padding:18px;text-align:center;color:#64748b;font-size:12px;">当前分析物暂无录入文献（系统已内置 WHO / GB 5749 权威限值用于自动分级）。可在上方新增、批量粘贴或导入 JSON 文献库。</div>';
          return;
        }
        const trs = allDisplay.map((r, i) => `
          <tr class="${r.isSelf ? 'bench-row-self' : ''}">
            <td>${i + 1}</td>
            <td>${escapeHtml(r.material)}</td>
            <td>${escapeHtml(r.method || 'SWASV')}</td>
            <td>${escapeHtml(r.linearRange || '--')}</td>
            <td>${escapeHtml(r.lodVal)} ${escapeHtml(r.unit || 'nM')}</td>
            <td><strong>${formatNmNice(r.lodNm)}</strong></td>
            <td>${escapeHtml(r.source || '')}</td>
            <td style="text-align:center;">${r.isSelf ? '当前' : `<button class="btn btn-xs btn-danger" data-del-bench="${r.id}">删</button>`}</td>
          </tr>
        `).join('');
        dom.benchTableWrap.innerHTML = `<table class="bench-table"><thead><tr><th>#</th><th>电极材料</th><th>方法</th><th>线性范围</th><th>LOD (原值)</th><th>换算 (nM)</th><th>文献/来源</th><th>操作</th></tr></thead><tbody>${trs}</tbody></table>`;
        dom.benchTableWrap.querySelectorAll('[data-del-bench]').forEach(btn => {
          btn.addEventListener('click', () => {
            AppState.lodBenchmarks = AppState.lodBenchmarks.filter(x => x.id !== btn.dataset.delBench);
            persistLodBenchmarks();
            renderBenchModalTable();
            renderLodBenchmarkUI();
          });
        });
      }

      function copyPaperBenchmarkTable(analyteKey) {
        const ak = analyteKey || AppState.lodAnalyte;
        const meta = ANALYTE_META[ak] || ANALYTE_META['Pb2+'];
        const fit = AppState.lodFitResult;
        const selfNm = (ak === AppState.lodAnalyte && fit && Number.isFinite(fit.lod)) ? convertConcToNm(fit.lod, AppState.lodConcUnit, ak) : NaN;
        const rows = AppState.lodBenchmarks
          .filter(b => b.analyte === ak)
          .map(b => ({ ...b, lodNm: convertConcToNm(Number(b.lodVal), b.unit, ak) }));
        if (Number.isFinite(selfNm) && selfNm > 0) {
          const enabledCs = AppState.lodRows.filter(r => r.enabled && Number.isFinite(r.conc)).map(r => r.conc);
          const rangeStr = enabledCs.length >= 2 ? `${Math.min(...enabledCs)}–${Math.max(...enabledCs)} ${AppState.lodConcUnit}` : '--';
          rows.push({ material: 'This work', method: 'SWASV', linearRange: rangeStr, lodVal: Number(fit.lod.toPrecision(4)), unit: AppState.lodConcUnit, lodNm: selfNm, source: 'This work' });
        }
        rows.sort((a, b) => (a.lodNm || Infinity) - (b.lodNm || Infinity));
        const lines = [`Electrode Material\tMethod\tLinear Range\tLOD (${meta.label})\tLOD (nM)\tReference`];
        for (const r of rows) {
          lines.push(`${r.material}\t${r.method || 'SWASV'}\t${r.linearRange || '--'}\t${r.lodVal} ${r.unit || 'nM'}\t${Number.isFinite(r.lodNm) ? Number(r.lodNm.toPrecision(4)) : '--'}\t${r.source || ''}`);
        }
        copyToClipboard(lines.join('\r\n'), `已复制 ${meta.label} 论文对比三线表（共 ${rows.length} 行，可直接粘贴至 Word / Excel）。`);
      }

      if (dom.btnOpenBenchModal) {
        dom.btnOpenBenchModal.addEventListener('click', () => {
          if (dom.selBenchModalAnalyte) {
            dom.selBenchModalAnalyte.innerHTML = Object.entries(ANALYTE_META).map(([k, v]) => `<option value="${k}">${v.label} (${k})</option>`).join('');
            dom.selBenchModalAnalyte.value = AppState.lodAnalyte;
          }
          renderBenchModalTable();
          if (dom.benchModal) dom.benchModal.classList.add('open');
        });
      }
      if (dom.btnCloseBenchModal) dom.btnCloseBenchModal.addEventListener('click', () => dom.benchModal.classList.remove('open'));
      if (dom.selBenchModalAnalyte) dom.selBenchModalAnalyte.addEventListener('change', renderBenchModalTable);
      if (dom.btnAddBenchRow) {
        dom.btnAddBenchRow.addEventListener('click', () => {
          const mat = (dom.inpBenchMaterial.value || '').trim();
          const lodV = Number(dom.inpBenchLod.value);
          if (!mat || !Number.isFinite(lodV) || lodV <= 0) { alert('请填写电极材料与大于 0 的 LOD 数值。'); return; }
          AppState.lodBenchmarks.push({
            id: `bench_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
            analyte: dom.selBenchModalAnalyte.value || AppState.lodAnalyte,
            material: mat,
            method: (dom.inpBenchMethod.value || 'SWASV').trim(),
            linearRange: (dom.inpBenchRange.value || '--').trim(),
            lodVal: lodV,
            unit: dom.selBenchUnit.value || 'nM',
            source: (dom.inpBenchSource.value || '').trim()
          });
          dom.inpBenchMaterial.value = ''; dom.inpBenchLod.value = ''; dom.inpBenchSource.value = '';
          persistLodBenchmarks();
          renderBenchModalTable();
          renderLodBenchmarkUI();
        });
      }
      if (dom.btnBenchPasteBatch) {
        dom.btnBenchPasteBatch.addEventListener('click', () => {
          const txt = prompt('请粘贴文献对比行（每行 Tab 或逗号分隔：电极材料  方法  线性范围  LOD数值  单位  文献来源）：');
          if (!txt || !txt.trim()) return;
          const ak = dom.selBenchModalAnalyte.value || AppState.lodAnalyte;
          let added = 0;
          for (const line of txt.split(/\r?\n/)) {
            const parts = line.trim().split(/\t|,/).map(x => x.trim()).filter(Boolean);
            if (parts.length < 2) continue;
            // 兼容 6 列 (材料 方法 范围 LOD 单位 来源) 或简写 3 列 (材料 LOD 单位)
            let material = parts[0], method = 'SWASV', linearRange = '--', lodVal = NaN, unit = 'nM', source = '';
            if (parts.length >= 5 && Number.isFinite(Number(parts[3]))) {
              method = parts[1]; linearRange = parts[2]; lodVal = Number(parts[3]); unit = parts[4]; source = parts[5] || '';
            } else if (Number.isFinite(Number(parts[1]))) {
              lodVal = Number(parts[1]); unit = parts[2] || 'nM'; source = parts[3] || '';
            }
            if (Number.isFinite(lodVal) && lodVal > 0) {
              AppState.lodBenchmarks.push({ id: `bench_${Date.now()}_${added}_${Math.random().toString(36).slice(2, 5)}`, analyte: ak, material, method, linearRange, lodVal, unit, source });
              added++;
            }
          }
          if (added > 0) {
            persistLodBenchmarks(); renderBenchModalTable(); renderLodBenchmarkUI();
            setStatus(`已批量导入 ${added} 条 ${ak} 文献对标记录并触发云同步。`);
          } else {
            alert('未识别到有效行，请确认每行至少包含「材料」与「LOD数值」。');
          }
        });
      }
      if (dom.btnBenchExportJson) {
        dom.btnBenchExportJson.addEventListener('click', () => {
          const payload = JSON.stringify({ schema: 'wk-dataproc-lod-benchmarks-v1', exportedAt: new Date().toISOString(), benchmarks: AppState.lodBenchmarks }, null, 2);
          triggerDownload(new Blob([payload], { type: 'application/json;charset=utf-8;' }), `WK-DataProc_LOD对标库_${getTodayDateStr()}.json`, `已导出 ${AppState.lodBenchmarks.length} 条 LOD 文献对标记录。`);
        });
      }
      if (dom.btnBenchImportJson && dom.benchJsonInput) {
        dom.btnBenchImportJson.addEventListener('click', () => dom.benchJsonInput.click());
        dom.benchJsonInput.addEventListener('change', async () => {
          const f = dom.benchJsonInput.files && dom.benchJsonInput.files[0]; dom.benchJsonInput.value = '';
          if (!f) return;
          try {
            const parsed = JSON.parse(await f.text());
            const arr = Array.isArray(parsed) ? parsed : (Array.isArray(parsed.benchmarks) ? parsed.benchmarks : []);
            const existIds = new Set(AppState.lodBenchmarks.map(x => x.id));
            let added = 0;
            for (const item of arr) {
              if (!item || !item.material || !Number.isFinite(Number(item.lodVal))) continue;
              const id = item.id || `bench_${Date.now()}_${added}_${Math.random().toString(36).slice(2, 5)}`;
              if (!existIds.has(id)) {
                AppState.lodBenchmarks.push({ id, analyte: item.analyte || AppState.lodAnalyte, material: item.material, method: item.method || 'SWASV', linearRange: item.linearRange || '--', lodVal: Number(item.lodVal), unit: item.unit || 'nM', source: item.source || '' });
                existIds.add(id); added++;
              }
            }
            persistLodBenchmarks(); renderBenchModalTable(); renderLodBenchmarkUI();
            setStatus(`已导入 ${added} 条 LOD 文献对标记录（共 ${AppState.lodBenchmarks.length} 条）并触发云同步。`);
          } catch (err) { alert(`导入 JSON 失败：${err.message}`); }
        });
      }
      if (dom.btnCopyBenchTable) dom.btnCopyBenchTable.addEventListener('click', () => copyPaperBenchmarkTable(AppState.lodAnalyte));
      if (dom.btnBenchCopyPaper) dom.btnBenchCopyPaper.addEventListener('click', () => copyPaperBenchmarkTable(dom.selBenchModalAnalyte ? dom.selBenchModalAnalyte.value : AppState.lodAnalyte));
      dom.btnSaveLod.addEventListener('click', () => {
        const fit = AppState.lodFitResult;
        if (!fit || AppState.lodRows.length < 2) return;
        const curDs = (AppState.datasets || []).find(d => d.id === AppState.activeDatasetId);
        const dsName = curDs ? curDs.name : (AppState.fileName || '默认数据集');
        const projName = getCurrentProjectDisplayName();
        const elecDisplay = canonicalizeElectrodeDisplay((curDs && curDs.meta && curDs.meta.boundElectrode) || extractElectrodeInfo(dsName).display);
        const elecKey = getElectrodeCanonicalKey(elecDisplay);
        const groups = getDistinctCalcGroups('lod');
        const activeG = (groups.length >= 2 && AppState.activeCalcGroup !== 'ALL' && groups.includes(AppState.activeCalcGroup)) ? AppState.activeCalcGroup : (groups[0] || AppState.lodAnalyte);
        const canon = normalizeAnalyteCanonical(activeG);
        const anKey = canon.known ? canon.key : AppState.lodAnalyte;
        const scopedRows = (groups.length >= 2 && AppState.activeCalcGroup !== 'ALL')
          ? AppState.lodRows.filter(r => inferGroupAndCondFromRow(r).group === activeG)
          : AppState.lodRows;
        const enCs = scopedRows.filter(r => r.enabled && Number.isFinite(r.conc)).map(r => r.conc);
        const linearRange = enCs.length >= 2 ? `${Math.min(...enCs)}–${Math.max(...enCs)} ${AppState.lodConcUnit}` : '--';
        const selSigObj = (AppState.savedSigmas || []).find(x => x.id === AppState.lodSelectedSigmaId);
        const lodNm = Number.isFinite(fit.lod) ? convertConcToNm(fit.lod, AppState.lodConcUnit, anKey) : NaN;
        const ev = Number.isFinite(fit.lod) ? evaluateLodBenchmark(fit.lod, AppState.lodConcUnit, anKey) : null;
        const nowStr = new Date().toLocaleString();
        const uniqueKey = `${projName}::${elecKey || dsName}::${anKey}`;
        const existIdx = AppState.savedLods.findIndex(r => r && (
          r.uniqueKey === uniqueKey ||
          (r.projectName === projName && r.analyte === anKey && (
            (curDs && r.datasetId && r.datasetId === curDs.id) ||
            getElectrodeCanonicalKey(r.electrode || r.datasetName || '') === elecKey
          ))
        ));
        const rec = {
          id: existIdx >= 0 ? AppState.savedLods[existIdx].id : `lod_${Date.now()}_${Math.random().toString(36).slice(2, 5)}`,
          origin: 'auto_lod',
          uniqueKey,
          name: `${elecDisplay}_${canon.label}`,
          projectName: projName,
          datasetId: curDs ? curDs.id : '',
          datasetName: dsName,
          electrode: elecDisplay,
          analyte: anKey,
          analyteLabel: canon.label,
          linearRange,
          concUnit: AppState.lodConcUnit,
          factor: AppState.lodFactor,
          sigmaName: selSigObj ? selSigObj.name : (Number.isFinite(fit.sigmaUsed) ? '手动输入σ' : ''),
          sigmaUsed: Number.isFinite(fit.sigmaUsed) ? fit.sigmaUsed : null,
          slope: fit.slope,
          intercept: fit.intercept,
          r2: fit.r2,
          n: fit.n,
          lod: Number.isFinite(fit.lod) ? fit.lod : null,
          lodNm: Number.isFinite(lodNm) ? lodNm : null,
          loq: Number.isFinite(fit.loq) ? fit.loq : null,
          grade: ev ? ev.grade : 'none',
          rows: scopedRows.map(r => ({ enabled: r.enabled, conc: r.conc, group: r.group || canon.label, yVal: r.yVal, yStr: r.yStr, sd: Number.isFinite(r.sd) ? r.sd : null, n: r.n || 0, source: r.source })),
          createdAt: existIdx >= 0 ? (AppState.savedLods[existIdx].createdAt || nowStr) : nowStr,
          updatedAt: nowStr
        };
        if (existIdx >= 0) AppState.savedLods[existIdx] = rec;
        else AppState.savedLods.unshift(rec);
        persistSavedLods(false);
        renderSavedLodLibrary();
        setStatus(`已${existIdx >= 0 ? '原地更新' : '同步存入'}全局 LOD 库「${rec.name}」（来源大项目：${projName}，后续子项目修改将自动实时更新）。`);
      });

      /* =========================================================================
         SECTION 8.5: 全项目一键自动计算 LOD & 全局跨项目 LOD 对比库 (v6.14.0)
         ========================================================================= */
      const AutoLodState = { items: [], skipped: [], pool: [], factor: 3 };
      const LodLibUIState = {
        view: 'matrix',
        selectedIds: new Set(),
        previewScope: 'cell',     // 'cell' | 'analyte' | 'all'
        selectedCellKey: '',      // `${elecKey}::${anKey}`
        selectedCellLabel: '',
        cellMuls: {},             // { [`${elecKey}::${anKey}`]: number }
        globalMul: 1.0,
        targetGrade: 'WHO',       // 'WHO' | 'A' | 'S'
        showBlankDrawer: false
      };

      function showAutoLodFeedback(msg, isError = false) {
        const el = document.getElementById('autoLodFooterHint');
        if (el) {
          el.textContent = msg;
          el.style.color = isError ? '#b91c1c' : '#15803d';
          el.style.fontWeight = '600';
        }
        setStatus(msg);
      }

      function autoExtractLodRowsForDataset(ds) {
        const st = ds.id === AppState.activeDatasetId ? AppState : ds.state;
        if (!st) return { lodRows: [], errBarRows: null, rowSource: '空数据集' };
        const scale = Number(st.errBarScale ?? AppState.errBarScale) || 1;
        // 1) 已有 lodRows
        if (Array.isArray(st.lodRows) && st.lodRows.length >= 2) {
          return {
            lodRows: st.lodRows.map(r => ({ ...r })),
            errBarRows: null,
            rowSource: '已有LOD表'
          };
        }
        // 2) 已有 errBarRows → 自动聚合成 lodRows
        if (Array.isArray(st.errBarRows) && st.errBarRows.length >= 2) {
          let uid = Number(st.lodUidCounter) || 1;
          const rows = st.errBarRows.map(er => {
            const stat = computeSampleStats((er.values || []).map(v => Number(v) * scale));
            const info = inferGroupAndCondFromRow(er);
            const guessC = Number.isFinite(info.concNum) ? info.concNum : parseConcNumber(er.label);
            const mean = stat ? stat.mean : NaN;
            const sd = (stat && stat.n >= 2) ? stat.sigma : NaN;
            return {
              uid: uid++, enabled: true, conc: guessC,
              group: info.group || '', condLabel: info.cond || er.label,
              yVal: mean, yStr: Number.isFinite(mean) ? formatScientificNice(mean) : '',
              sd, n: stat ? stat.n : 0, errBarUid: er.uid,
              source: `误差棒-${er.label}(n=${stat ? stat.n : 0})`
            };
          });
          return { lodRows: rows, errBarRows: null, rowSource: '由误差棒自动构建' };
        }
        // 3) 已有 peakStats → 按目标峰与浓度聚合
        if (Array.isArray(st.peakStats) && st.peakStats.length >= 2) {
          const stats = st.peakStats.slice().sort((a, b) => (a.groupOrder - b.groupOrder) || (a.seriesIdx - b.seriesIdx));
          const seriesArr = Array.isArray(st.series) ? st.series : [];
          // 尝试将未命名的 峰1~峰N 按 sigmaTargetEps 自动识别目标物
          const eps = (AppState.sigmaTargetEps || []).filter(t => t && Number.isFinite(Number(t.ep)));
          const groupRename = new Map();
          const rawGroups = [...new Set(stats.map(x => x.groupName || `峰${x.groupOrder}`))];
          for (const g of rawGroups) {
            if (/^峰\d+$/.test(g) && eps.length > 0) {
              const xs = stats.filter(x => (x.groupName || `峰${x.groupOrder}`) === g && Number.isFinite(x.xVal)).map(x => x.xVal);
              if (xs.length > 0) {
                const meanX = xs.reduce((a, b) => a + b, 0) / xs.length;
                let bestT = null, bestD = Infinity;
                for (const t of eps) {
                  const d = Math.abs(meanX - Number(t.ep));
                  if (d <= 0.08 && d < bestD) { bestD = d; bestT = t; }
                }
                if (bestT) groupRename.set(g, bestT.label || bestT.analyte);
              }
            }
          }
          const distinctG = new Set(stats.map(x => groupRename.get(x.groupName || `峰${x.groupOrder}`) || x.groupName || `峰${x.groupOrder}`));
          const multiG = distinctG.size > 1;
          const bucket = new Map();
          for (const ps of stats) {
            const ser = seriesArr[ps.seriesIdx];
            const sName = ser ? ser.name : '';
            const cond = ser ? extractConditionNameFromSeries(sName) : (ps.groupName || `峰${ps.groupOrder}`);
            const origG = ps.groupName || `峰${ps.groupOrder}`;
            const pGroup = groupRename.get(origG) || origG;
            const key = multiG ? `${pGroup}__${cond}` : cond;
            if (!bucket.has(key)) bucket.set(key, { vals: [], uids: [], group: pGroup, cond, concNum: parseConcNumber(cond), label: multiG ? `${cond} (${pGroup})` : cond });
            bucket.get(key).vals.push(ps.yVal);
            bucket.get(key).uids.push(ps.uid);
          }
          let eUid = Number(st.errBarUidCounter) || 1;
          let lUid = Number(st.lodUidCounter) || 1;
          const errRows = Array.from(bucket.values()).map(g => ({
            uid: eUid++, label: g.label, group: g.group, condLabel: g.cond, concNum: g.concNum,
            values: g.vals, statUids: g.uids, source: '峰统计自动归类'
          }));
          const lodRows = errRows.map(er => {
            const stat = computeSampleStats(er.values.map(v => Number(v) * scale));
            return {
              uid: lUid++, enabled: true, conc: er.concNum,
              group: er.group, condLabel: er.condLabel,
              yVal: stat ? stat.mean : NaN, yStr: stat ? formatScientificNice(stat.mean) : '',
              sd: (stat && stat.n >= 2) ? stat.sigma : NaN, n: stat ? stat.n : 0,
              errBarUid: er.uid, source: `自动汇总-${er.label}(n=${stat ? stat.n : 0})`
            };
          });
          return { lodRows, errBarRows: errRows, rowSource: '由峰统计自动构建' };
        }
        return { lodRows: [], errBarRows: null, rowSource: '未寻峰' };
      }

      function computeAutoLodItemMetrics(item) {
        const factor = Number(AutoLodState.factor) || 3;
        const slopeAbs = item.fit ? Math.abs(item.fit.slope) : NaN;
        const sigRec = item.selectedPoolId ? AutoLodState.pool.find(p => p.poolId === item.selectedPoolId) : null;
        const sigmaVal = sigRec ? Number(sigRec.sigma) : NaN;
        item.sigmaRec = sigRec || null;
        item.sigmaVal = sigmaVal;
        item.lod = (Number.isFinite(sigmaVal) && sigmaVal > 0 && Number.isFinite(slopeAbs) && slopeAbs > 1e-24)
          ? (factor * sigmaVal / slopeAbs) : NaN;
        item.loq = (Number.isFinite(sigmaVal) && sigmaVal > 0 && Number.isFinite(slopeAbs) && slopeAbs > 1e-24)
          ? (10 * sigmaVal / slopeAbs) : NaN;
        const anKey = item.analyteCanon.known ? item.analyteCanon.key : 'Pb2+';
        item.lodNm = Number.isFinite(item.lod) ? convertConcToNm(item.lod, item.concUnit, anKey) : NaN;
        item.benchEval = Number.isFinite(item.lod) ? evaluateLodBenchmark(item.lod, item.concUnit, anKey) : null;
      }

      function runAutoProjectLodScan() {
        saveCurrentDatasetState();
        const includeRef = Boolean(dom.chkAutoLodIncludeRef && dom.chkAutoLodIncludeRef.checked);
        const factor = Number(dom.selAutoLodFactor ? dom.selAutoLodFactor.value : AppState.lodFactor) || 3;
        AutoLodState.factor = factor;
        const pool = buildSigmaCandidatePool();
        AutoLodState.pool = pool;
        const items = [];
        const skipped = [];

        for (const ds of (AppState.datasets || [])) {
          if (!ds) continue;
          const dsName = ds.name || '未命名子项目';
          if (/空白|blank|sigma|σ/i.test(dsName)) {
            skipped.push({ name: dsName, reason: '空白子项目（用于提供 σ 基准）' });
            continue;
          }
          const isRef = isDatasetReference(ds) || /^(\[参考\]|\[参照\]|\[复制\]|REF_)/i.test(dsName.trim());
          if (isRef && !includeRef) {
            skipped.push({ name: dsName, reason: '外部复制/参考子项目（默认跳过，可勾选上方包含）' });
            continue;
          }
          if (NON_CALIBRATION_DS_RE.test(dsName)) {
            skipped.push({ name: dsName, reason: '条件优化 / 非校准曲线类子项目（无需计算 LOD，自动跳过）' });
            continue;
          }
          const extracted = autoExtractLodRowsForDataset(ds);
          if (!extracted.lodRows || extracted.lodRows.length < 2) {
            skipped.push({ name: dsName, reason: '尚未寻峰或导入有效浓度点（需 ≥2 个浓度）' });
            continue;
          }
          const st = ds.id === AppState.activeDatasetId ? AppState : ds.state;
          const concUnit = (st && st.lodConcUnit) || AppState.lodConcUnit || 'μM';
          const dsElec = (ds.meta && ds.meta.boundElectrode) ? ds.meta.boundElectrode : extractElectrodeInfo(dsName).display;

          // 按目标物分组拆分
          const gSeen = [], gSet = new Set();
          for (const r of extracted.lodRows) {
            const info = inferGroupAndCondFromRow(r);
            const g = info.group || '默认';
            if (!gSet.has(g)) { gSet.add(g); gSeen.push(g); }
          }
          let dsAdded = 0;
          for (const g of gSeen) {
            const gRows = extracted.lodRows.filter(r => (inferGroupAndCondFromRow(r).group || '默认') === g);
            const pts = gRows.filter(r => r.enabled !== false && Number.isFinite(Number(r.conc)) && Number.isFinite(Number(r.yVal)))
              .map(r => ({ c: Number(r.conc), y: Number(r.yVal) }));
            if (pts.length < 2) continue;
            const reg = computeLinearRegression(pts);
            if (!reg || !Number.isFinite(reg.slope) || Math.abs(reg.slope) <= 1e-24) continue;

            // 识别目标物名称
            let targetLabel = g;
            let epHint = NaN;
            if (st && Array.isArray(st.peakStats)) {
              const pStats = st.peakStats.filter(ps => (ps.groupName || `峰${ps.groupOrder}`) === g && Number.isFinite(ps.xVal));
              if (pStats.length > 0) epHint = pStats.reduce((a, b) => a + b.xVal, 0) / pStats.length;
            }
            if (g === '默认' || /^峰\d+$/.test(g)) {
              if (Number.isFinite(epHint)) {
                const eps = (AppState.sigmaTargetEps || []).filter(t => t && Number.isFinite(Number(t.ep)));
                let bestT = null, bestD = Infinity;
                for (const t of eps) { const d = Math.abs(epHint - Number(t.ep)); if (d <= 0.08 && d < bestD) { bestD = d; bestT = t; } }
                if (bestT) targetLabel = bestT.label || bestT.analyte;
              }
              if (targetLabel === '默认' || /^峰\d+$/.test(targetLabel)) {
                const fromName = inferAnalyteFromText(dsName);
                if (fromName) targetLabel = fromName.label;
              }
            }
            const analyteCanon = normalizeAnalyteCanonical(targetLabel);
            if (!Number.isFinite(epHint)) {
              const epHit = (AppState.sigmaTargetEps || []).find(t => normalizeAnalyteCanonical(t.label || t.analyte).clean === analyteCanon.clean);
              if (epHit && Number.isFinite(Number(epHit.ep))) epHint = Number(epHit.ep);
            }

            const matched = matchSigmaForDatasetTarget(dsName, ds.meta || {}, analyteCanon.label, epHint, pool);
            const cs = pts.map(p => p.c);
            const linearRange = `${Math.min(...cs)}–${Math.max(...cs)} ${concUnit}`;
            const item = {
              rowId: `${ds.id}::${g}`,
              checked: Boolean(matched.rec),
              datasetId: ds.id,
              datasetName: dsName,
              electrode: dsElec,
              rawGroup: g,
              analyteCanon,
              epHint,
              concUnit,
              linearRange,
              rowSource: extracted.rowSource,
              autoBuiltLodRows: extracted.lodRows,
              autoBuiltErrRows: extracted.errBarRows,
              rows: gRows,
              fit: reg,
              matchLevel: matched.level,
              matchNote: matched.note,
              selectedPoolId: matched.rec ? matched.rec.poolId : ''
            };
            computeAutoLodItemMetrics(item);
            items.push(item);
            dsAdded++;
          }
          if (dsAdded === 0) {
            skipped.push({ name: dsName, reason: '浓度点不足 2 个或浓度数值未填，无法线性拟合' });
          }
        }
        AutoLodState.items = items;
        AutoLodState.skipped = skipped;
      }

      function renderAutoLodModal() {
        const items = AutoLodState.items;
        const skipped = AutoLodState.skipped;
        const matchedCnt = items.filter(it => Number.isFinite(it.lod)).length;
        const missingCnt = items.length - matchedCnt;
        const dsTotal = new Set(items.map(it => it.datasetId)).size;
        if (dom.autoLodKpiStrip) {
          dom.autoLodKpiStrip.innerHTML = `
            <span class="kpi-pill">当前大项目: <strong>${escapeHtml(getCurrentProjectDisplayName())}</strong></span>
            <span class="kpi-pill">可算子项目: <strong>${dsTotal}</strong> 个</span>
            <span class="kpi-pill">目标物曲线: <strong>${items.length}</strong> 条</span>
            <span class="kpi-pill" style="border-color:#86efac;background:#f0fdf4;color:#15803d;">已自动匹配 σ: <strong>${matchedCnt}</strong> 条</span>
            <span class="kpi-pill" style="${missingCnt > 0 ? 'border-color:#fca5a5;background:#fef2f2;color:#b91c1c;' : ''}">缺 σ / 待指定: <strong>${missingCnt}</strong> 条</span>
            <span class="kpi-pill">可用 σ 池: <strong>${AutoLodState.pool.length}</strong> 条（含工程空白）</span>
          `;
        }
        if (dom.autoLodSkippedBox && dom.autoLodSkippedList) {
          dom.autoLodSkippedBox.querySelector('summary').textContent = `查看跳过的子项目与原因（${skipped.length} 个）`;
          dom.autoLodSkippedList.innerHTML = skipped.length === 0
            ? '<div style="color:#94a3b8;">无跳过子项目</div>'
            : skipped.map(s => `<div>• <strong>${escapeHtml(s.name)}</strong>：${escapeHtml(s.reason)}</div>`).join('');
        }
        if (!dom.autoLodTableWrap) return;
        if (items.length === 0) {
          dom.autoLodTableWrap.innerHTML = '<div style="padding:28px;text-align:center;color:#64748b;font-size:12.5px;">当前大项目中暂无可直接拟合 LOD 的子项目。<br/>请先在目标子项目中完成「框选寻峰」或导入 LOD 数据点后再点击重新扫描。</div>';
          return;
        }
        const poolOptions = (selectedId) => {
          const opts = [`<option value="">-- 未匹配（仅算线性方程）--</option>`];
          for (const p of AutoLodState.pool) {
            const sel = p.poolId === selectedId ? ' selected' : '';
            opts.push(`<option value="${escapeHtml(p.poolId)}"${sel}>${escapeHtml(p.name)} (σ=${formatScientificNice(p.sigma)})</option>`);
          }
          return opts.join('');
        };
        const badgeCls = lv => lv === 'bound' ? 'match-bound' : (lv === 'exact' ? 'match-exact' : (lv === 'fuzzy' ? 'match-fuzzy' : 'match-missing'));
        const rowsHtml = items.map((it, idx) => {
          const sign = it.fit.intercept >= 0 ? '+' : '-';
          const eqStr = `I=${formatScientificNice(it.fit.slope)}C${sign}${formatScientificNice(Math.abs(it.fit.intercept))}`;
          const lodTxt = Number.isFinite(it.lod)
            ? `<strong>${formatScientificNice(it.lod)} ${escapeHtml(it.concUnit)}</strong><div style="font-size:10.5px;color:#6d28d9;">${escapeHtml(formatNmNice(it.lodNm))}</div>`
            : `<span style="color:#94a3b8;">缺 σ</span>`;
          const loqTxt = Number.isFinite(it.loq) ? `${formatScientificNice(it.loq)} ${escapeHtml(it.concUnit)}` : '--';
          const gradeTxt = it.benchEval && it.benchEval.grade !== 'none'
            ? `<span class="lod-grade-badge grade-${it.benchEval.grade}">${it.benchEval.grade}级</span>`
            : `<span style="color:#94a3b8;font-size:11px;">--</span>`;
          return `
            <tr data-auto-idx="${idx}">
              <td style="text-align:center;"><input type="checkbox" data-auto-chk="${idx}" ${it.checked ? 'checked' : ''} /></td>
              <td><div style="font-weight:600;color:#1e293b;">${escapeHtml(it.datasetName)}</div><div style="font-size:10.5px;color:#64748b;">${escapeHtml(it.rowSource)}</div></td>
              <td><input type="text" data-auto-elec="${idx}" value="${escapeHtml(it.electrode)}" style="width:128px;padding:2px 5px;border:1px solid #cbd5e1;border-radius:4px;font-size:11.5px;" title="修改电极名后自动重新匹配 σ 并记忆到该子项目" /></td>
              <td><strong>${escapeHtml(it.analyteCanon.label)}</strong></td>
              <td style="white-space:nowrap;">${escapeHtml(it.linearRange)}<div style="font-size:10.5px;color:#64748b;">N=${it.fit.n}</div></td>
              <td style="font-family:Consolas,monospace;font-size:11px;"><div>${escapeHtml(eqStr)}</div><div style="color:${it.fit.r2 >= 0.99 ? '#15803d' : '#b45309'};font-weight:600;">R²=${it.fit.r2.toFixed(5)}</div></td>
              <td>
                <div style="display:flex;flex-direction:column;gap:3px;">
                  <select data-auto-sig="${idx}" style="max-width:255px;padding:2px 4px;border:1px solid #cbd5e1;border-radius:4px;font-size:11px;">${poolOptions(it.selectedPoolId)}</select>
                  <div><span class="match-badge ${badgeCls(it.matchLevel)}">${escapeHtml(it.matchNote)}</span></div>
                </div>
              </td>
              <td style="white-space:nowrap;">${lodTxt}</td>
              <td style="white-space:nowrap;font-size:11px;color:#475569;">${loqTxt}</td>
              <td style="text-align:center;">${gradeTxt}</td>
            </tr>
          `;
        }).join('');

        dom.autoLodTableWrap.innerHTML = `
          <table class="bench-table">
            <thead>
              <tr>
                <th style="width:30px;text-align:center;">选</th>
                <th>子项目</th>
                <th>识别电极 (可编辑)</th>
                <th>目标物</th>
                <th>线性范围 / N</th>
                <th>拟合方程 & R²</th>
                <th>匹配 σ（支持改选并记忆）</th>
                <th>LOD (${AutoLodState.factor}σ/S)</th>
                <th>LOQ (10σ/S)</th>
                <th style="text-align:center;">分级</th>
              </tr>
            </thead>
            <tbody>${rowsHtml}</tbody>
          </table>
        `;

        dom.autoLodTableWrap.querySelectorAll('[data-auto-chk]').forEach(chk => {
          chk.addEventListener('change', () => {
            const idx = Number(chk.dataset.autoChk);
            if (items[idx]) items[idx].checked = chk.checked;
          });
        });
        dom.autoLodTableWrap.querySelectorAll('[data-auto-sig]').forEach(sel => {
          sel.addEventListener('change', () => {
            const idx = Number(sel.dataset.autoSig);
            const it = items[idx];
            if (!it) return;
            it.selectedPoolId = sel.value;
            it.matchLevel = sel.value ? 'bound' : 'missing';
            it.matchNote = sel.value ? '手动指定(已记忆)' : '未选择σ';
            if (sel.value) it.checked = true;
            computeAutoLodItemMetrics(it);
            // 持久化记忆到该子项目 meta
            const ds = (AppState.datasets || []).find(d => d.id === it.datasetId);
            if (ds) {
              ds.meta = ds.meta ? { ...ds.meta } : {};
              ds.meta.boundSigmaMap = ds.meta.boundSigmaMap ? { ...ds.meta.boundSigmaMap } : {};
              if (sel.value) ds.meta.boundSigmaMap[it.analyteCanon.key] = sel.value;
              else delete ds.meta.boundSigmaMap[it.analyteCanon.key];
            }
            renderAutoLodModal();
          });
        });
        dom.autoLodTableWrap.querySelectorAll('[data-auto-elec]').forEach(inp => {
          inp.addEventListener('change', () => {
            const idx = Number(inp.dataset.autoElec);
            const it = items[idx];
            if (!it) return;
            const newElec = inp.value.trim() || extractElectrodeInfo(it.datasetName).display;
            const ds = (AppState.datasets || []).find(d => d.id === it.datasetId);
            if (ds) {
              ds.meta = ds.meta ? { ...ds.meta } : {};
              ds.meta.boundElectrode = newElec;
            }
            // 同子项目所有目标物一起更新电极并重新匹配 σ
            for (const sib of items) {
              if (sib.datasetId !== it.datasetId) continue;
              sib.electrode = newElec;
              const reMatch = matchSigmaForDatasetTarget(sib.datasetName, ds ? ds.meta : { boundElectrode: newElec }, sib.analyteCanon.label, sib.epHint, AutoLodState.pool);
              sib.matchLevel = reMatch.level;
              sib.matchNote = reMatch.note;
              sib.selectedPoolId = reMatch.rec ? reMatch.rec.poolId : '';
              if (reMatch.rec) sib.checked = true;
              computeAutoLodItemMetrics(sib);
            }
            renderAutoLodModal();
          });
        });
      }

      function openAutoLodModal() {
        if (dom.selAutoLodFactor) dom.selAutoLodFactor.value = String(AppState.lodFactor || 3);
        if (dom.btnAutoLodOpenLib) dom.btnAutoLodOpenLib.textContent = `打开 LOD 对比库 (${AppState.savedLods.length})`;
        const hintEl = document.getElementById('autoLodFooterHint');
        if (hintEl) {
          hintEl.textContent = '提示：下拉修改某行匹配的 σ 后会自动记忆到该子项目，下次一键计算直接沿用。';
          hintEl.style.color = '#64748b';
          hintEl.style.fontWeight = '400';
        }
        runAutoProjectLodScan();
        renderAutoLodModal();
        if (dom.autoLodModal) dom.autoLodModal.classList.add('open');
      }

      function writeBackAutoLodToDatasets() {
        const chosen = AutoLodState.items.filter(it => it.checked);
        if (chosen.length === 0) { showAutoLodFeedback('请先勾选至少 1 条记录。', true); return; }
        const byDs = new Map();
        for (const it of chosen) {
          if (!byDs.has(it.datasetId)) byDs.set(it.datasetId, []);
          byDs.get(it.datasetId).push(it);
        }
        let updatedDs = 0;
        for (const [dsId, list] of byDs.entries()) {
          const ds = (AppState.datasets || []).find(d => d.id === dsId);
          if (!ds) continue;
          ds.meta = ds.meta ? { ...ds.meta } : {};
          ds.meta.boundElectrode = list[0].electrode;
          ds.meta.boundSigmaMap = ds.meta.boundSigmaMap ? { ...ds.meta.boundSigmaMap } : {};
          for (const it of list) {
            if (it.selectedPoolId) ds.meta.boundSigmaMap[it.analyteCanon.key] = it.selectedPoolId;
          }
          const isCur = ds.id === AppState.activeDatasetId;
          const st = isCur ? AppState : ds.state;
          if (!st) continue;
          const firstWithBuilt = list.find(x => x.autoBuiltLodRows && x.autoBuiltLodRows.length >= 2);
          if ((!Array.isArray(st.lodRows) || st.lodRows.length < 2) && firstWithBuilt) {
            st.lodRows = firstWithBuilt.autoBuiltLodRows.map(r => ({ ...r }));
            if ((!Array.isArray(st.errBarRows) || st.errBarRows.length === 0) && firstWithBuilt.autoBuiltErrRows) {
              st.errBarRows = firstWithBuilt.autoBuiltErrRows.map(r => ({ ...r }));
            }
          }
          const firstSig = list.find(x => x.sigmaRec);
          if (firstSig && firstSig.sigmaRec) {
            st.lodSelectedSigmaId = firstSig.sigmaRec.sigmaId || '';
            st.lodManualSigma = Number(firstSig.sigmaRec.sigma);
            if (isCur) {
              if (dom.selLodSigma) dom.selLodSigma.value = st.lodSelectedSigmaId;
              if (dom.numLodManualSigma) dom.numLodManualSigma.value = st.lodManualSigma;
            }
          }
          st.lodFactor = Number(AutoLodState.factor) || 3;
          if (isCur && dom.selLodFactor) dom.selLodFactor.value = String(st.lodFactor);
          updatedDs++;
        }
        saveCurrentDatasetState();
        refreshAll();
        showAutoLodFeedback(`✓ 已写回 ${updatedDs} 个子项目（共 ${chosen.length} 条目标物 LOD 与 σ 绑定），切至对应子项目即可查看拟合图。`);
        if (dom.btnAutoLodWriteBack) {
          const origTxt = '写回各子项目 LOD';
          dom.btnAutoLodWriteBack.textContent = `✓ 已写回 (${updatedDs}个)`;
          setTimeout(() => { if (dom.btnAutoLodWriteBack) dom.btnAutoLodWriteBack.textContent = origTxt; }, 2200);
        }
      }

      function exportAutoLodProcessXlsx() {
        const chosen = AutoLodState.items.filter(it => it.checked);
        if (chosen.length === 0) { alert('请先勾选至少 1 条要导出的 LOD 记录。'); return; }
        const projName = getCurrentProjectDisplayName();
        const factor = Number(AutoLodState.factor) || 3;
        const usedNames = new Set();

        // Sheet 1: LOD汇总对比
        const s1Head = [['序号', '来源大项目', '子项目', '电极材料', '目标物', '线性范围', '点数 N', '拟合方程', '斜率 S', '截距 b', 'R²', '匹配 σ 名称', 'σ 值', '判据系数 k', 'LOD (原单位)', 'LOD 单位', 'LOD (nM)', 'LOQ (原单位)', 'WHO 对比', '评级', '匹配状态']];
        const s1Str = [], s1Num = [];
        chosen.forEach((it, idx) => {
          const sign = it.fit.intercept >= 0 ? '+' : '-';
          const eqStr = `Y = ${formatScientificNice(it.fit.slope)} C ${sign} ${formatScientificNice(Math.abs(it.fit.intercept))}`;
          const whoStr = it.benchEval && Number.isFinite(it.benchEval.whoRatio)
            ? (it.benchEval.whoRatio >= 1 ? `优于WHO ${it.benchEval.whoRatio.toFixed(1)}×` : `高于WHO ${(1 / it.benchEval.whoRatio).toFixed(1)}×`)
            : '--';
          const gradeStr = it.benchEval && it.benchEval.grade !== 'none' ? `${it.benchEval.grade}级` : '--';
          s1Str.push([
            String(idx + 1), projName, it.datasetName, it.electrode, it.analyteCanon.label, it.linearRange, String(it.fit.n),
            eqStr, String(it.fit.slope), String(it.fit.intercept), it.fit.r2.toFixed(6),
            it.sigmaRec ? it.sigmaRec.name : '未匹配',
            Number.isFinite(it.sigmaVal) ? String(it.sigmaVal) : '',
            String(factor),
            Number.isFinite(it.lod) ? String(it.lod) : '',
            it.concUnit,
            Number.isFinite(it.lodNm) ? String(Number(it.lodNm.toPrecision(6))) : '',
            Number.isFinite(it.loq) ? String(it.loq) : '',
            whoStr, gradeStr, it.matchNote
          ]);
          s1Num.push([
            idx + 1, NaN, NaN, NaN, NaN, NaN, it.fit.n,
            NaN, it.fit.slope, it.fit.intercept, it.fit.r2,
            NaN, it.sigmaVal, factor, it.lod, NaN, it.lodNm, it.loq, NaN, NaN, NaN
          ]);
        });

        // Sheet 2: 拟合计算明细（每个浓度点 + 残差 + 代入公式行）
        const s2Head = [['子项目', '电极材料', '目标物', '参与拟合', '浓度 C', '浓度单位', '实测均值 Y', '误差棒 ±SD', '拟合预测 Ŷ', '残差 (Y-Ŷ)', '平行数 n', '来源 / 计算过程']];
        const s2Str = [], s2Num = [];
        for (const it of chosen) {
          for (const r of it.rows) {
            const cVal = Number(r.conc), yVal = Number(r.yVal), sdVal = Number(r.sd);
            const yHat = Number.isFinite(cVal) ? (it.fit.slope * cVal + it.fit.intercept) : NaN;
            const resid = (Number.isFinite(yVal) && Number.isFinite(yHat)) ? (yVal - yHat) : NaN;
            s2Str.push([
              it.datasetName, it.electrode, it.analyteCanon.label, r.enabled !== false ? '是' : '否',
              Number.isFinite(cVal) ? String(cVal) : '', it.concUnit,
              Number.isFinite(yVal) ? String(yVal) : '', Number.isFinite(sdVal) ? String(sdVal) : '',
              Number.isFinite(yHat) ? String(yHat) : '', Number.isFinite(resid) ? String(resid) : '',
              r.n ? String(r.n) : '', r.source || ''
            ]);
            s2Num.push([NaN, NaN, NaN, NaN, cVal, NaN, yVal, sdVal, yHat, resid, r.n || NaN, NaN]);
          }
          const formulaDesc = Number.isFinite(it.lod)
            ? `S=${formatScientificNice(Math.abs(it.fit.slope))}, R²=${it.fit.r2.toFixed(6)}, σ=${formatScientificNice(it.sigmaVal)}, LOD=${factor}×σ/S=${formatScientificNice(it.lod)} ${it.concUnit} (${formatNmNice(it.lodNm)})`
            : `S=${formatScientificNice(Math.abs(it.fit.slope))}, R²=${it.fit.r2.toFixed(6)}（缺 σ 未算 LOD）`;
          s2Str.push([it.datasetName, it.electrode, it.analyteCanon.label, '【计算结论】', '', it.concUnit, '', '', '', '', String(it.fit.n), formulaDesc]);
          s2Num.push([NaN, NaN, NaN, NaN, NaN, NaN, NaN, NaN, NaN, NaN, it.fit.n, NaN]);
          s2Str.push(['', '', '', '', '', '', '', '', '', '', '', '']);
          s2Num.push([NaN, NaN, NaN, NaN, NaN, NaN, NaN, NaN, NaN, NaN, NaN, NaN]);
        }

        // Sheet 3: 引用Sigma溯源
        const s3Head = [['序号', 'σ 记录名称', '来源类型', '对应电极', '目标物', '取样电位 Ep (V)', '空白均值 ȳ', '标准偏差 σ', '单位', '样本数 N']];
        const s3Str = [], s3Num = [];
        const seenSig = new Set();
        let sIdx = 1;
        for (const it of chosen) {
          if (!it.sigmaRec || seenSig.has(it.sigmaRec.poolId)) continue;
          seenSig.add(it.sigmaRec.poolId);
          const sv = it.sigmaRec;
          s3Str.push([
            String(sIdx), sv.name, sv.sourceType === 'saved' ? '已保存 σ 库' : '工程空白实时提取',
            sv.electrode ? sv.electrode.display : '--', sv.analyte ? sv.analyte.label : '--',
            Number.isFinite(sv.targetX) ? String(sv.targetX) : '',
            Number.isFinite(sv.mean) ? String(sv.mean) : '',
            String(sv.sigma), sv.unit || 'A', sv.n ? String(sv.n) : ''
          ]);
          s3Num.push([sIdx, NaN, NaN, NaN, NaN, sv.targetX, sv.mean, sv.sigma, NaN, sv.n || NaN]);
          sIdx++;
        }

        const sheets = [
          { name: sanitizeSheetName('LOD汇总对比', usedNames), headerMatrix: s1Head, strMatrix: s1Str, numMatrix: s1Num },
          { name: sanitizeSheetName('拟合计算明细', usedNames), headerMatrix: s2Head, strMatrix: s2Str, numMatrix: s2Num },
          { name: sanitizeSheetName('引用Sigma溯源', usedNames), headerMatrix: s3Head, strMatrix: s3Str, numMatrix: s3Num }
        ];
        const fname = `${projName}_全项目LOD计算全过程_${getTodayDateStr()}.xlsx`;
        triggerDownload(buildMultiSheetXlsxBlob(sheets), fname, `已导出全项目 LOD 计算过程 Excel：${fname}（3 张工作表，共 ${chosen.length} 条记录）。`);
      }

      function saveAutoLodToGlobalLibrary() {
        const chosen = AutoLodState.items.filter(it => it.checked);
        if (chosen.length === 0) { alert('请先勾选至少 1 条要存入 LOD 库的记录。'); return; }
        const projName = getCurrentProjectDisplayName();
        const factor = Number(AutoLodState.factor) || 3;
        const nowStr = new Date().toLocaleString();
        let added = 0, updated = 0;

        for (const it of chosen) {
          const anKey = it.analyteCanon.known ? it.analyteCanon.key : it.analyteCanon.label;
          const elecDisp = canonicalizeElectrodeDisplay(it.electrode);
          const elecKey = getElectrodeCanonicalKey(elecDisp);
          const uniqueKey = `${projName}::${elecKey || it.datasetName}::${anKey}`;
          const existIdx = AppState.savedLods.findIndex(r => {
            if (!r) return false;
            return r.uniqueKey === uniqueKey || (
              r.projectName === projName && r.analyte === anKey && (
                (r.datasetId && r.datasetId === it.datasetId) ||
                getElectrodeCanonicalKey(r.electrode || r.datasetName || '') === elecKey
              )
            );
          });
          const rec = {
            id: existIdx >= 0 ? AppState.savedLods[existIdx].id : `lod_${Date.now()}_${added}_${Math.random().toString(36).slice(2, 5)}`,
            origin: 'auto_lod',
            uniqueKey,
            name: `${elecDisp}_${it.analyteCanon.label}`,
            projectName: projName,
            datasetId: it.datasetId,
            datasetName: it.datasetName,
            electrode: elecDisp,
            analyte: anKey,
            analyteLabel: it.analyteCanon.label,
            linearRange: it.linearRange,
            concUnit: it.concUnit,
            factor,
            sigmaName: it.sigmaRec ? it.sigmaRec.name : '',
            sigmaUsed: Number.isFinite(it.sigmaVal) ? it.sigmaVal : null,
            slope: it.fit.slope,
            intercept: it.fit.intercept,
            r2: it.fit.r2,
            n: it.fit.n,
            lod: Number.isFinite(it.lod) ? it.lod : null,
            lodNm: Number.isFinite(it.lodNm) ? it.lodNm : null,
            loq: Number.isFinite(it.loq) ? it.loq : null,
            grade: it.benchEval ? it.benchEval.grade : 'none',
            rows: it.rows.map(r => ({ enabled: r.enabled !== false, conc: Number(r.conc), group: it.analyteCanon.label, yVal: Number(r.yVal), yStr: r.yStr || String(r.yVal), sd: Number.isFinite(Number(r.sd)) ? Number(r.sd) : null, n: r.n || 0, source: r.source || '' })),
            createdAt: existIdx >= 0 ? (AppState.savedLods[existIdx].createdAt || nowStr) : nowStr,
            updatedAt: nowStr
          };
          if (existIdx >= 0) { AppState.savedLods[existIdx] = rec; updated++; }
          else { AppState.savedLods.unshift(rec); added++; }
        }
        persistSavedLods(false);
        renderSavedLodLibrary();
        if (dom.btnAutoLodOpenLib) dom.btnAutoLodOpenLib.textContent = `打开 LOD 对比库 (${AppState.savedLods.length})`;
        showAutoLodFeedback(`✓ 已存入全局 LOD 库：新增 ${added} 条、更新 ${updated} 条（库内共 ${AppState.savedLods.length} 条），点右上角「打开 LOD 对比库」可跨项目对比。`);
        if (dom.btnAutoLodSaveToLib) {
          const origTxt = '一键存入全局 LOD 库';
          dom.btnAutoLodSaveToLib.textContent = `✓ 已入库 (共${AppState.savedLods.length}条)`;
          setTimeout(() => { if (dom.btnAutoLodSaveToLib) dom.btnAutoLodSaveToLib.textContent = origTxt; }, 2400);
        }
      }

      function getFilteredLodLibRecords() {
        const norm = (AppState.savedLods || []).map(normalizeSavedLodRecord).filter(Boolean);
        const fAn = dom.selLodLibAnalyte ? dom.selLodLibAnalyte.value : 'ALL';
        const fProj = dom.selLodLibProject ? dom.selLodLibProject.value : 'ALL';
        const kw = (dom.inpLodLibSearch ? dom.inpLodLibSearch.value : '').trim().toLowerCase();
        const sortBy = dom.selLodLibSort ? dom.selLodLibSort.value : 'lod_asc';
        let out = norm.filter(r => {
          if (fAn !== 'ALL' && r.analyte !== fAn && r.analyteLabel !== fAn) return false;
          if (fProj !== 'ALL' && r.projectName !== fProj) return false;
          if (kw) {
            const hay = `${r.electrode} ${r.datasetName} ${r.projectName} ${r.analyteLabel} ${r.name}`.toLowerCase();
            if (!hay.includes(kw)) return false;
          }
          return true;
        });
        out.sort((a, b) => {
          if (sortBy === 'lod_asc') return (Number.isFinite(a.lodNm) ? a.lodNm : Infinity) - (Number.isFinite(b.lodNm) ? b.lodNm : Infinity);
          if (sortBy === 'lod_desc') return (Number.isFinite(b.lodNm) ? b.lodNm : -Infinity) - (Number.isFinite(a.lodNm) ? a.lodNm : -Infinity);
          if (sortBy === 'slope_desc') return Math.abs(b.slope || 0) - Math.abs(a.slope || 0);
          if (sortBy === 'r2_desc') return (b.r2 || 0) - (a.r2 || 0);
          return String(b.updatedAt || b.createdAt || '').localeCompare(String(a.updatedAt || a.createdAt || ''));
        });
        return out;
      }

      function refreshLodLibFilterOptions() {
        const norm = (AppState.savedLods || []).map(normalizeSavedLodRecord).filter(Boolean);
        if (dom.selLodLibAnalyte) {
          const prev = dom.selLodLibAnalyte.value || 'ALL';
          const ans = [...new Set(norm.map(r => r.analyteLabel))];
          dom.selLodLibAnalyte.innerHTML = `<option value="ALL">全部目标物 (${ans.length})</option>` + ans.map(a => `<option value="${escapeHtml(a)}">${escapeHtml(a)}</option>`).join('');
          if ([...dom.selLodLibAnalyte.options].some(o => o.value === prev)) dom.selLodLibAnalyte.value = prev;
        }
        if (dom.selLodLibProject) {
          const prev = dom.selLodLibProject.value || 'ALL';
          const projs = [...new Set(norm.map(r => r.projectName))];
          dom.selLodLibProject.innerHTML = `<option value="ALL">全部大项目 (${projs.length})</option>` + projs.map(p => `<option value="${escapeHtml(p)}">${escapeHtml(p)}</option>`).join('');
          if ([...dom.selLodLibProject.options].some(o => o.value === prev)) dom.selLodLibProject.value = prev;
        }
      }

      function renameElectrodeInLodLib(projectName, oldElectrode) {
        const input = prompt(`将「${projectName}」中的电极「${oldElectrode}」重命名为（若输入已有电极名将自动合并为同一行）：`, oldElectrode);
        if (!input || !input.trim()) return;
        const targetDisp = canonicalizeElectrodeDisplay(input.trim());
        const oldKey = getElectrodeCanonicalKey(oldElectrode);
        const newKey = getElectrodeCanonicalKey(targetDisp);
        let touched = 0;
        for (const r of (AppState.savedLods || [])) {
          if (!r || r.projectName !== projectName) continue;
          if (getElectrodeCanonicalKey(r.electrode || r.datasetName || '') === oldKey || r.electrode === oldElectrode) {
            const anCanon = normalizeAnalyteCanonical(r.analyteLabel || r.analyte || '');
            const anKey = anCanon.known ? anCanon.key : (r.analyte || '');
            r.electrode = targetDisp;
            r.name = `${targetDisp}_${anCanon.label}`;
            r.uniqueKey = `${projectName}::${newKey || r.datasetName}::${anKey}`;
            touched++;
          }
        }
        if (touched > 0) {
          persistSavedLods(true);
          renderSavedLodLibrary();
          renderLodLibModal();
          setStatus(`已将「${oldElectrode}」归并/重命名为「${targetDisp}」（共更新 ${touched} 条记录并同步云端）。`);
        }
      }

      function showLodLibFeedback(msg, isWarn = false) {
        if (!dom.lodLibFeedbackBar) return;
        dom.lodLibFeedbackBar.textContent = msg;
        dom.lodLibFeedbackBar.style.display = msg ? '' : 'none';
        dom.lodLibFeedbackBar.style.background = isWarn ? '#fef3c7' : '#ecfdf5';
        dom.lodLibFeedbackBar.style.borderColor = isWarn ? '#fcd34d' : '#86efac';
        dom.lodLibFeedbackBar.style.color = isWarn ? '#92400e' : '#166534';
        if (msg) setStatus(msg);
      }

      function getLodCellKey(r) {
        const eKey = r.electrodeKey || getElectrodeCanonicalKey(r.electrode || '');
        const anC = normalizeAnalyteCanonical(r.analyte || r.analyteLabel || '');
        const anKey = anC.known ? anC.key : (r.analyte || r.analyteLabel || '');
        return `${eKey}::${anKey}`;
      }

      function getEffectiveMulForRecord(r) {
        if (LodLibUIState.previewScope === 'all') return Number(LodLibUIState.globalMul) || 1.0;
        const ck = getLodCellKey(r);
        const v = Number(LodLibUIState.cellMuls[ck]);
        return (Number.isFinite(v) && v > 0) ? v : 1.0;
      }

      function enrichLodLibRecordWithPreview(r) {
        const mul = getEffectiveMulForRecord(r);
        const isPreviewing = Math.abs(mul - 1.0) > 1e-3;
        const anC = normalizeAnalyteCanonical(r.analyte || r.analyteLabel || '');
        const anKey = anC.known ? anC.key : (r.analyte || 'Pb2+');
        const origSigma = (r.sigmaUsed !== null && r.sigmaUsed !== undefined && Number.isFinite(Number(r.sigmaUsed))) ? Number(r.sigmaUsed) : NaN;
        const effSigma = Number.isFinite(origSigma) ? origSigma * mul : NaN;
        const effLodVal = Number.isFinite(r.lodVal) ? r.lodVal * mul : NaN;
        const effLodNm = Number.isFinite(r.lodNm) ? r.lodNm * mul : NaN;
        const origLoq = (r.loq !== null && r.loq !== undefined && Number.isFinite(Number(r.loq))) ? Number(r.loq) : NaN;
        const effLoq = Number.isFinite(origLoq) ? origLoq * mul : NaN;
        const bench = evaluateLodBenchmark(effLodVal, r.concUnit || 'μM', anKey);
        const origBench = evaluateLodBenchmark(r.lodVal, r.concUnit || 'μM', anKey);
        const blankInfo = findSourceBlankDatasetForElectrode(r.electrode);
        const activeBlankMeta = blankInfo.activeDs ? getBlankRunMeta(blankInfo.activeDs) : null;
        return {
          ...r,
          cellKey: getLodCellKey(r),
          anKey,
          mul,
          isPreviewing,
          origSigma,
          effSigma,
          effLodVal,
          effLodNm,
          effLoq,
          bench,
          origBench,
          hasBlankInProject: Boolean(blankInfo.activeDs),
          activeBlankMeta
        };
      }

      function syncLodLibPreviewControls(enrichedRecs) {
        const list = Array.isArray(enrichedRecs) ? enrichedRecs : [];
        // 若未锁定单元格或已不在筛选中，默认自动选中第一条有效记录
        if (list.length > 0 && (!LodLibUIState.selectedCellKey || !list.some(x => x.cellKey === LodLibUIState.selectedCellKey))) {
          const first = list.find(x => Number.isFinite(x.lodVal)) || list[0];
          LodLibUIState.selectedCellKey = first.cellKey;
          LodLibUIState.selectedCellLabel = `${first.electrode} · ${first.analyteLabel}`;
        }
        if (dom.selLodLibPreviewScope) dom.selLodLibPreviewScope.value = LodLibUIState.previewScope;
        if (dom.selLodLibTargetGrade) dom.selLodLibTargetGrade.value = LodLibUIState.targetGrade;

        let curMul = 1.0;
        if (LodLibUIState.previewScope === 'all') {
          curMul = LodLibUIState.globalMul;
          if (dom.lblLodLibPreviewTarget) dom.lblLodLibPreviewTarget.textContent = `全库统一 (${list.length} 条)`;
        } else if (LodLibUIState.previewScope === 'analyte') {
          const selRec = list.find(x => x.cellKey === LodLibUIState.selectedCellKey) || list[0];
          const anLabel = selRec ? selRec.analyteLabel : '--';
          curMul = selRec ? getEffectiveMulForRecord(selRec) : 1.0;
          if (dom.lblLodLibPreviewTarget) dom.lblLodLibPreviewTarget.textContent = `全部 ${anLabel}`;
        } else {
          const selRec = list.find(x => x.cellKey === LodLibUIState.selectedCellKey);
          curMul = selRec ? getEffectiveMulForRecord(selRec) : 1.0;
          if (dom.lblLodLibPreviewTarget) {
            const bTag = selRec ? (selRec.hasBlankInProject ? ' · 空白就绪' : ' · 需打开空白工程') : '';
            dom.lblLodLibPreviewTarget.textContent = selRec ? `${selRec.electrode} · ${selRec.analyteLabel}${bTag}` : '点击下方格选中';
          }
        }
        const clampedSlider = Math.max(0.01, Math.min(3.00, curMul));
        if (dom.rngLodLibPreviewMul) dom.rngLodLibPreviewMul.value = clampedSlider.toFixed(2);
        if (dom.numLodLibPreviewMul) dom.numLodLibPreviewMul.value = formatPreviewMulNum(curMul);

        // 统计全库达标汇总
        let validCnt = 0, whoPass = 0, gS = 0, gA = 0, gB = 0, gC = 0;
        const previewKeys = new Set();
        for (const r of list) {
          if (r.isPreviewing) previewKeys.add(r.cellKey);
          if (r.bench && r.bench.valid) {
            validCnt++;
            if (r.bench.whoRatio >= 1) whoPass++;
            if (r.bench.grade === 'S') gS++;
            else if (r.bench.grade === 'A') gA++;
            else if (r.bench.grade === 'B') gB++;
            else if (r.bench.grade === 'C') gC++;
          }
        }
        if (dom.lodLibReachSummary) {
          const preTxt = previewKeys.size > 0
            ? ` · <strong style="color:#d97706;">预演中 ${previewKeys.size} 项</strong>`
            : '';
          dom.lodLibReachSummary.innerHTML = validCnt > 0
            ? `WHO 达标 <strong style="color:${whoPass === validCnt ? '#15803d' : '#b45309'};">${whoPass}/${validCnt}</strong> · <span class="lod-mini-grade g-S">S:${gS}</span><span class="lod-mini-grade g-A">A:${gA}</span><span class="lod-mini-grade g-B">B:${gB}</span><span class="lod-mini-grade g-C">C:${gC}</span>${preTxt}`
            : '暂无可评估 LOD 记录';
        }

        // 更新空白实验管理按钮计数与抽屉
        const blankGroups = listBlankRunsByElectrode();
        let totalRuns = 0, extraRuns = 0;
        for (const g of blankGroups.values()) {
          totalRuns += g.runs.length;
          extraRuns += g.runs.filter(r => !r.isOriginal).length;
        }
        if (dom.btnLodLibBlankRuns) {
          dom.btnLodLibBlankRuns.textContent = extraRuns > 0
            ? `空白实验管理 (${totalRuns}·含${extraRuns}次调优)`
            : `空白实验管理 (${totalRuns})`;
        }
        renderLodLibBlankRunsDrawer(blankGroups);
        renderLodLibPendingPlanBanner();
      }

      function renderLodLibPendingPlanBanner() {
        if (!dom.lodLibPendingPlanBanner) return;
        const plan = loadPendingBlankPlan();
        if (!plan || !Array.isArray(plan.items) || plan.items.length === 0) {
          dom.lodLibPendingPlanBanner.style.display = 'none';
          return;
        }
        const readyCnt = plan.items.filter(it => Boolean(findSourceBlankDatasetForElectrode(it.electrodeDisp || it.electrodeRaw).activeDs)).length;
        dom.lodLibPendingPlanBanner.style.display = 'flex';
        dom.lodLibPendingPlanBanner.innerHTML = `
          <span>检测到已暂存的跨工程空白调优预演方案（共 <strong>${plan.items.length}</strong> 项，当前工程已匹配空白曲线 <strong>${readyCnt}</strong> 项 · 暂存于 ${escapeHtml(plan.savedAt || '')}）</span>
          <span style="display:flex;gap:6px;">
            <button class="btn btn-xs btn-calc" id="btnLoadPendingBlankPlan">载入预演倍率${readyCnt > 0 ? '并预览' : ''}</button>
            <button class="btn btn-xs" id="btnClearPendingBlankPlan">清除暂存</button>
          </span>
        `;
        const btnLoad = document.getElementById('btnLoadPendingBlankPlan');
        const btnClr = document.getElementById('btnClearPendingBlankPlan');
        if (btnLoad) {
          btnLoad.addEventListener('click', () => {
            LodLibUIState.previewScope = 'cell';
            LodLibUIState.cellMuls = {};
            for (const it of plan.items) {
              const ck = `${it.electrodeKey || getElectrodeCanonicalKey(it.electrodeDisp)}::${it.analyteKey}`;
              LodLibUIState.cellMuls[ck] = Number(it.mul) || 1.0;
            }
            if (plan.items[0]) {
              const f0 = plan.items[0];
              LodLibUIState.selectedCellKey = `${f0.electrodeKey || getElectrodeCanonicalKey(f0.electrodeDisp)}::${f0.analyteKey}`;
              LodLibUIState.selectedCellLabel = `${f0.electrodeDisp} · ${f0.analyteLabel}`;
            }
            if (dom.selLodLibBlankScope && plan.scope) dom.selLodLibBlankScope.value = plan.scope;
            renderLodLibModal();
            showLodLibFeedback(`已载入 ${plan.items.length} 项暂存预演倍率（当前工程已匹配 ${readyCnt} 项空白曲线，确认后点「按预演倍率同步调优空白曲线」即可落地）。`, readyCnt === 0);
          });
        }
        if (btnClr) {
          btnClr.addEventListener('click', () => {
            savePendingBlankPlan(null);
            renderLodLibPendingPlanBanner();
            showLodLibFeedback('已清除暂存的跨工程空白调优方案。');
          });
        }
      }

      function renderLodLibBlankRunsDrawer(blankGroupsInput) {
        if (!dom.lodLibBlankRunsDrawer) return;
        dom.lodLibBlankRunsDrawer.style.display = LodLibUIState.showBlankDrawer ? '' : 'none';
        if (!LodLibUIState.showBlankDrawer) return;
        const groups = blankGroupsInput || listBlankRunsByElectrode();
        if (groups.size === 0) {
          dom.lodLibBlankRunsDrawer.innerHTML = '<div style="color:#64748b;text-align:center;padding:8px;">当前打开的 .wkdp 工程中暂无空白实验数据集。打开含空白曲线的工程（如 <code>2026.12.16_混合离子与空白.wkdp</code>）后即可管理并同步调优。</div>';
          return;
        }
        const blocks = [];
        for (const g of groups.values()) {
          const runRows = g.runs.map(r => {
            const st = r.ds.id === AppState.activeDatasetId ? AppState : r.ds.state;
            const sigSummary = (st && Array.isArray(st.sigmaMultiResults) && st.sigmaMultiResults.length > 0)
              ? st.sigmaMultiResults.slice(0, 4).map(x => `${escapeHtml(x.label || x.analyte)}:${formatScientificNice(x.sigma)}`).join(' · ')
              : '点击设为生效自动提取各离子 σ';
            const tagHtml = r.isOriginal
              ? '<span class="match-badge match-bound">原始空白(第1次)</span>'
              : `<span class="match-badge match-fuzzy">第${r.runNo}次空白</span>`;
            const actHtml = r.isActive
              ? '<span class="match-badge match-exact">当前生效</span>'
              : `<button class="btn btn-xs" data-blank-activate="${escapeHtml(r.id)}">设为生效</button>`;
            const delHtml = r.isOriginal
              ? '<span style="color:#94a3b8;font-size:10.5px;">原始保留</span>'
              : `<button class="btn btn-xs btn-danger" data-blank-del="${escapeHtml(r.id)}" title="删除此次空白实验（若当前生效将自动回退并刷新跨项目 LOD 库）">删除</button>`;
            return `
              <div class="lod-blank-run-item">
                <div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap;">
                  ${tagHtml}
                  <strong>${escapeHtml(r.name)}</strong>
                  ${r.createdAt ? `<span style="color:#94a3b8;font-size:10.5px;">(${escapeHtml(r.createdAt)})</span>` : ''}
                  <span style="color:#64748b;font-size:10.5px;font-family:Consolas,monospace;">${sigSummary}</span>
                </div>
                <div style="display:flex;align-items:center;gap:5px;">
                  ${actHtml}
                  ${delHtml}
                </div>
              </div>
            `;
          }).join('');
          blocks.push(`
            <div style="margin-bottom:6px;border:1px solid #e2e8f0;border-radius:5px;background:#fff;padding:4px 8px;">
              <div style="font-weight:700;color:#334155;font-size:11.5px;padding-bottom:3px;border-bottom:1px solid #f1f5f9;">电极：${escapeHtml(g.electrodeDisplay)}（共 ${g.runs.length} 次空白实验）</div>
              ${runRows}
            </div>
          `);
        }
        dom.lodLibBlankRunsDrawer.innerHTML = blocks.join('');
        dom.lodLibBlankRunsDrawer.querySelectorAll('[data-blank-activate]').forEach(btn => {
          btn.addEventListener('click', () => {
            const res = setActiveBlankRun(btn.dataset.blankActivate);
            renderLodLibModal();
            if (res) showLodLibFeedback(`✓ 已切换生效空白为「${res.blankDsName}」，并联动刷新全局 LOD 库 ${res.updatedLods} 条跨项目记录。`);
          });
        });
        dom.lodLibBlankRunsDrawer.querySelectorAll('[data-blank-del]').forEach(btn => {
          btn.addEventListener('click', () => {
            if (deleteBlankRunDataset(btn.dataset.blankDel, false)) {
              renderLodLibModal();
              showLodLibFeedback('✓ 已删除指定空白实验并完成自动回退与跨项目 LOD 联动刷新。');
            }
          });
        });
      }

      function formatPreviewMulNum(mul) {
        const v = Number(mul);
        if (!Number.isFinite(v) || v <= 0) return '1.00';
        if (v < 0.01) return v.toFixed(4);
        if (v < 0.1) return v.toFixed(3);
        return v.toFixed(2);
      }

      function applyLodLibPreviewMulInput(rawVal) {
        let mul = Number(rawVal);
        if (!Number.isFinite(mul) || mul <= 0) mul = 1.0;
        mul = Math.max(0.0001, Math.min(10.0, mul));
        const recs = getFilteredLodLibRecords().map(enrichLodLibRecordWithPreview);
        if (LodLibUIState.previewScope === 'all') {
          LodLibUIState.globalMul = mul;
        } else if (LodLibUIState.previewScope === 'analyte') {
          const selRec = recs.find(x => x.cellKey === LodLibUIState.selectedCellKey) || recs[0];
          if (selRec) {
            for (const r of recs) {
              if (r.anKey === selRec.anKey) LodLibUIState.cellMuls[r.cellKey] = mul;
            }
          }
        } else {
          if (!LodLibUIState.selectedCellKey && recs.length > 0) {
            LodLibUIState.selectedCellKey = recs[0].cellKey;
            LodLibUIState.selectedCellLabel = `${recs[0].electrode} · ${recs[0].analyteLabel}`;
          }
          if (LodLibUIState.selectedCellKey) LodLibUIState.cellMuls[LodLibUIState.selectedCellKey] = mul;
        }
        renderLodLibModal();
      }

      function autoReverseLodLibPreviewMul() {
        const recs = getFilteredLodLibRecords().map(enrichLodLibRecordWithPreview);
        if (recs.length === 0) return;
        const tgt = LodLibUIState.targetGrade || 'WHO';
        const tgtName = tgt === 'S' ? '文献 S 级' : (tgt === 'A' ? '文献 A 级' : 'WHO 限值');
        const calcTargetMul = (r) => {
          if (!r.origBench || !r.origBench.valid) return null;
          const cutNm = tgt === 'S' ? r.origBench.sCutNm : (tgt === 'A' ? r.origBench.aCutNm : r.origBench.whoNm);
          if (!Number.isFinite(cutNm) || cutNm <= 0 || !Number.isFinite(r.origBench.userNm) || r.origBench.userNm <= 0) return null;
          if (r.origBench.userNm <= cutNm) return { alreadyPass: true, ratio: cutNm / r.origBench.userNm, mul: 1.0 };
          // 留 2% 余量确保严格达标，支持下探至 0.0001×（适配高 LOD 项反推 A/S 级）
          const rawNeed = (cutNm / r.origBench.userNm) * 0.98;
          const need = Math.max(0.0001, Math.min(3.0, Number(rawNeed.toPrecision(4))));
          return { alreadyPass: false, mul: need };
        };

        // 按 (电极 × 目标物) 聚合跨大项目记录，取所有关联大项目中「最严（最小）」倍率，确保跨项目全部达标 (v6.15.1)
        const computeStrictestByKey = (list) => {
          const map = new Map(); // cellKey -> { mul, allPass, minRatio, count, sample }
          for (const r of list) {
            const info = calcTargetMul(r);
            if (!info) continue;
            const prev = map.get(r.cellKey);
            if (!prev) {
              map.set(r.cellKey, {
                mul: info.alreadyPass ? 1.0 : info.mul,
                allPass: info.alreadyPass,
                minRatio: info.alreadyPass ? info.ratio : 0,
                count: 1,
                sample: r
              });
            } else {
              prev.count++;
              if (!info.alreadyPass) {
                prev.allPass = false;
                prev.mul = Math.min(prev.mul, info.mul);
              } else if (prev.allPass) {
                prev.minRatio = Math.min(prev.minRatio, info.ratio);
              }
            }
          }
          return map;
        };

        if (LodLibUIState.previewScope === 'cell') {
          const selKey = LodLibUIState.selectedCellKey || (recs[0] ? recs[0].cellKey : '');
          const matched = recs.filter(x => x.cellKey === selKey);
          if (matched.length === 0) return;
          const strictMap = computeStrictestByKey(matched);
          const agg = strictMap.get(selKey);
          const sel = matched[0];
          if (!agg) { showLodLibFeedback(`「${sel.electrode} · ${sel.analyteLabel}」暂无有效 LOD，无法反推。`, true); return; }
          if (agg.allPass) {
            LodLibUIState.cellMuls[selKey] = 1.0;
            renderLodLibModal();
            showLodLibFeedback(`「${sel.electrode} · ${sel.analyteLabel}」${agg.count > 1 ? `（跨 ${agg.count} 个大项目）` : ''}当前均已达到 ${tgtName}（最严项优于阈值 ${agg.minRatio.toFixed(2)}×），无需缩小 σ。`);
            return;
          }
          LodLibUIState.cellMuls[selKey] = agg.mul;
          renderLodLibModal();
          showLodLibFeedback(`已反推「${sel.electrode} · ${sel.analyteLabel}」${agg.count > 1 ? `（兼顾 ${agg.count} 个大项目取最严）` : ''}达到 ${tgtName} 所需倍率：${formatPreviewMulNum(agg.mul)}×（仅预演，点右侧按钮可同步调优空白曲线）。`);
          return;
        }

        // 按目标物 / 全库批量反推未达标项（跨大项目同电极同目标取最严倍率，确保一次全部达标）
        const selRec = recs.find(x => x.cellKey === LodLibUIState.selectedCellKey) || recs[0];
        const scopeList = (LodLibUIState.previewScope === 'analyte' && selRec)
          ? recs.filter(r => r.anKey === selRec.anKey)
          : recs;
        const strictMap = computeStrictestByKey(scopeList);
        LodLibUIState.previewScope = 'cell';
        let touched = 0;
        for (const [ck, agg] of strictMap.entries()) {
          if (!agg.allPass) {
            LodLibUIState.cellMuls[ck] = agg.mul;
            touched++;
          } else {
            delete LodLibUIState.cellMuls[ck];
          }
        }
        renderLodLibModal();
        showLodLibFeedback(touched > 0
          ? `已按跨项目最严口径为 ${touched} 组未达 ${tgtName} 的（电极 × 目标物）反推并填入达标倍率，当前范围内所有记录均已达标。`
          : `当前范围内全部记录已达到 ${tgtName}，无需额外缩小 σ。`);
      }

      function executeLodLibApplyBlank() {
        const recs = getFilteredLodLibRecords().map(enrichLodLibRecordWithPreview);
        const taskMap = new Map();
        for (const r of recs) {
          if (!r.isPreviewing) continue;
          if (taskMap.has(r.cellKey)) continue;
          const ep = getDefaultEpForAnalyte(r.anKey);
          taskMap.set(r.cellKey, {
            cellKey: r.cellKey,
            electrodeRaw: r.electrode,
            electrodeDisp: r.electrode,
            electrodeKey: r.electrodeKey || getElectrodeCanonicalKey(r.electrode),
            analyteKey: r.anKey,
            analyteLabel: r.analyteLabel,
            targetEp: ep,
            mul: r.mul,
            hasBlank: r.hasBlankInProject
          });
        }
        const tasks = Array.from(taskMap.values());
        if (tasks.length === 0) {
          showLodLibFeedback('当前所有项预演倍率均为 1.00×，请先拖滑块或点「反推达标倍率」后再执行空白调优。', true);
          return;
        }
        const scope = dom.selLodLibBlankScope ? dom.selLodLibBlankScope.value : 'local';
        const readyTasks = tasks.filter(t => t.hasBlank);
        const missingTasks = tasks.filter(t => !t.hasBlank);

        if (readyTasks.length === 0) {
          const elecList = [...new Set(missingTasks.map(t => t.electrodeDisp))].join('、');
          const okSave = confirm(
            `当前打开的工程中未找到电极【${elecList}】的空白曲线，无法直接调优空白数据（系统绝不脱离真实空白单独修改 LOD）。\n\n` +
            `是否将这 ${missingTasks.length} 项预演倍率方案暂存？\n打开含对应空白的 .wkdp 工程后进入本弹窗即可一键载入并同步调优空白曲线。`
          );
          if (okSave) {
            savePendingBlankPlan({ savedAt: new Date().toLocaleString(), scope, items: missingTasks });
            renderLodLibPendingPlanBanner();
            showLodLibFeedback(`已暂存 ${missingTasks.length} 项空白调优预演方案；打开含【${elecList}】空白的 .wkdp 后可一键落地。`, true);
          }
          return;
        }

        // 构造清晰的变更确认摘要
        const elecSummaryLines = [];
        const byElecPreview = new Map();
        for (const t of readyTasks) {
          if (!byElecPreview.has(t.electrodeKey)) byElecPreview.set(t.electrodeKey, []);
          byElecPreview.get(t.electrodeKey).push(t);
        }
        for (const [, list] of byElecPreview.entries()) {
          const f = findSourceBlankDatasetForElectrode(list[0].electrodeDisp);
          const runAction = f.sessionDs
            ? `复用本次会话空白「${f.sessionDs.name}」`
            : `保留原空白不变，新建「${getBlankRunMeta(f.activeDs).baseName}_第${f.runs.reduce((m, r) => Math.max(m, r.runNo), 1) + 1}次」`;
          const detail = list.map(x => `${x.analyteLabel} (${formatPreviewMulNum(x.mul)}×)`).join('、');
          elecSummaryLines.push(`• ${list[0].electrodeDisp} [${detail}] → ${runAction}`);
        }
        const missNote = missingTasks.length > 0
          ? `\n\n注：另有 ${missingTasks.length} 项（${[...new Set(missingTasks.map(t => t.electrodeDisp))].join('、')}）当前工程无空白曲线，将自动暂存待打开对应工程后应用。`
          : '';
        const scopeLabel = scope === 'local' ? '仅调对应目标电位区 (±0.08V，互不干扰其他离子)' : '整条空白曲线';
        if (!confirm(
          `确认执行「按预演倍率同步调优空白曲线」？\n调优范围：${scopeLabel}\n\n${elecSummaryLines.join('\n')}\n\n` +
          `联动效果：重算真实 σ → 更新 σ 库 → 一起刷新当前工程及全局 LOD 库中所有跨大项目的同电极记录。${missNote}`
        )) return;

        const res = applyBlankTuningBatch(readyTasks, scope);
        // 清理已应用项的预演倍率
        if (LodLibUIState.previewScope === 'all') {
          LodLibUIState.globalMul = 1.0;
        } else {
          for (const t of readyTasks) delete LodLibUIState.cellMuls[t.cellKey];
        }
        // 更新或清空暂存方案
        if (missingTasks.length > 0) {
          savePendingBlankPlan({ savedAt: new Date().toLocaleString(), scope, items: missingTasks });
        } else {
          const oldPlan = loadPendingBlankPlan();
          if (oldPlan && Array.isArray(oldPlan.items)) {
            const doneKeys = new Set(readyTasks.map(t => t.cellKey));
            const left = oldPlan.items.filter(it => !doneKeys.has(`${it.electrodeKey || getElectrodeCanonicalKey(it.electrodeDisp)}::${it.analyteKey}`));
            savePendingBlankPlan(left.length > 0 ? { ...oldPlan, items: left } : null);
          }
        }
        renderLodLibModal();
        const runNames = res.appliedRuns.map(r => r.blankDsName).join('、');
        showLodLibFeedback(`✓ 已保留原空白不变，同步调优写入「${runNames}」（本次会话合并为同一次空白实验），并联动刷新 ${res.totalUpdatedLods} 条跨项目 LOD 记录${missingTasks.length > 0 ? `；另暂存 ${missingTasks.length} 项待打开空白工程后执行` : ''}。`);
      }

      function renderLodLibModal() {
        refreshLodLibFilterOptions();
        const rawRecs = getFilteredLodLibRecords();
        const recs = rawRecs.map(enrichLodLibRecordWithPreview);
        const sortBy = dom.selLodLibSort ? dom.selLodLibSort.value : 'lod_asc';
        if (sortBy === 'lod_asc') recs.sort((a, b) => (Number.isFinite(a.effLodNm) ? a.effLodNm : Infinity) - (Number.isFinite(b.effLodNm) ? b.effLodNm : Infinity));
        else if (sortBy === 'lod_desc') recs.sort((a, b) => (Number.isFinite(b.effLodNm) ? b.effLodNm : -Infinity) - (Number.isFinite(a.effLodNm) ? a.effLodNm : -Infinity));

        if (dom.lodLibStatsBadge) dom.lodLibStatsBadge.textContent = `显示 ${recs.length} / 总计 ${AppState.savedLods.length} 条`;
        if (dom.btnLodLibViewList) dom.btnLodLibViewList.classList.toggle('active', LodLibUIState.view === 'list');
        if (dom.btnLodLibViewMatrix) dom.btnLodLibViewMatrix.classList.toggle('active', LodLibUIState.view === 'matrix');
        syncLodLibPreviewControls(recs);
        if (!dom.lodLibTableWrap) return;

        if (recs.length === 0) {
          dom.lodLibTableWrap.innerHTML = '<div style="padding:32px;text-align:center;color:#64748b;font-size:12.5px;">当前筛选条件下暂无已保存 LOD 记录。<br/>可点击「一键算全项目 LOD」批量算出全项目结果并一键存入全局 LOD 库。</div>';
          return;
        }

        if (LodLibUIState.view === 'matrix') {
          const analytes = [...new Set(recs.map(r => r.analyteLabel))];
          const rowMap = new Map();
          for (const r of recs) {
            const rk = `${r.electrodeKey || getElectrodeCanonicalKey(r.electrode)}@@${r.projectName}`;
            if (!rowMap.has(rk)) rowMap.set(rk, { electrode: r.electrode, projectName: r.projectName, cells: new Map() });
            const cur = rowMap.get(rk).cells.get(r.analyteLabel);
            if (!cur || (Number.isFinite(r.effLodNm) && (!Number.isFinite(cur.effLodNm) || r.effLodNm < cur.effLodNm))) {
              rowMap.get(rk).cells.set(r.analyteLabel, r);
            }
          }
          const bestByAnalyte = new Map();
          for (const an of analytes) {
            let best = Infinity;
            for (const row of rowMap.values()) {
              const cell = row.cells.get(an);
              if (cell && Number.isFinite(cell.effLodNm) && cell.effLodNm < best) best = cell.effLodNm;
            }
            if (Number.isFinite(best)) bestByAnalyte.set(an, best);
          }
          const headCols = analytes.map(a => `<th style="text-align:center;">${escapeHtml(a)}</th>`).join('');
          const bodyRows = Array.from(rowMap.values()).map(row => {
            const tds = analytes.map(an => {
              const c = row.cells.get(an);
              if (!c) return '<td style="text-align:center;color:#cbd5e1;">--</td>';
              const isBest = Number.isFinite(c.effLodNm) && Math.abs(c.effLodNm - bestByAnalyte.get(an)) <= 1e-12 && rowMap.size > 1;
              const isSelected = c.cellKey === LodLibUIState.selectedCellKey && LodLibUIState.previewScope !== 'all';
              const origDisp = Number.isFinite(c.lodNm) ? formatNmNice(c.lodNm) : (Number.isFinite(c.lodVal) ? `${formatScientificNice(c.lodVal)} ${c.concUnit}` : '缺σ');
              const effDisp = Number.isFinite(c.effLodNm) ? formatNmNice(c.effLodNm) : (Number.isFinite(c.effLodVal) ? `${formatScientificNice(c.effLodVal)} ${c.concUnit}` : '缺σ');
              const mainLine = c.isPreviewing
                ? `<span class="lod-orig-strike">${escapeHtml(origDisp)}</span>→ <strong style="color:#d97706;">${escapeHtml(effDisp)}</strong><span class="lod-mul-tag">${formatPreviewMulNum(c.mul)}×</span>`
                : `<span>${escapeHtml(effDisp)}</span>`;
              const bestTag = isBest ? ' <span style="font-size:10px;background:#16a34a;color:#fff;padding:0 4px;border-radius:3px;">最优</span>' : '';
              let benchHtml = '';
              if (c.bench && c.bench.valid) {
                const whoTxt = c.bench.whoRatio >= 1
                  ? `<span class="lod-who-pass">优WHO ${c.bench.whoRatio.toFixed(1)}×</span>`
                  : `<span class="lod-who-fail">超WHO ${(1 / c.bench.whoRatio).toFixed(1)}×</span>`;
                benchHtml = `<div style="margin-top:2px;"><span class="lod-mini-grade g-${c.bench.grade}">${c.bench.grade}级</span>${whoTxt}</div>`;
              }
              const tdCls = [isBest ? 'lod-matrix-best' : '', 'lod-cell-clickable', isSelected ? 'lod-cell-selected' : ''].filter(Boolean).join(' ');
              return `<td class="${tdCls}" data-lib-select-cell="${escapeHtml(c.cellKey)}" data-lib-select-label="${escapeHtml(`${c.electrode} · ${c.analyteLabel}`)}" style="text-align:center;" title="单击选中此格调整 σ 预演倍率${c.hasBlankInProject ? '（当前工程空白就绪）' : '（当前工程无此电极空白，仅预演）'}">
                <div>${mainLine}${bestTag}</div>
                <div style="font-size:10px;color:#475569;font-weight:400;">R²=${Number(c.r2 || 0).toFixed(4)} · S=${formatScientificNice(Math.abs(c.slope || 0))}</div>
                ${benchHtml}
              </td>`;
            }).join('');
            return `<tr><td data-lib-rename-proj="${escapeHtml(row.projectName)}" data-lib-rename-elec="${escapeHtml(row.electrode)}" style="cursor:pointer;" title="双击可改名或合并到已有电极"><strong>${escapeHtml(row.electrode)}</strong></td><td style="font-size:11px;color:#64748b;">${escapeHtml(row.projectName)}</td>${tds}</tr>`;
          }).join('');
          dom.lodLibTableWrap.innerHTML = `
            <table class="bench-table">
              <thead><tr><th>电极材料 <span style="font-weight:400;font-size:10.5px;color:#94a3b8;">(双击合并/改名)</span></th><th>来源大项目</th>${headCols}</tr></thead>
              <tbody>${bodyRows}</tbody>
            </table>
          `;
          dom.lodLibTableWrap.querySelectorAll('[data-lib-rename-elec]').forEach(td => {
            td.addEventListener('dblclick', () => renameElectrodeInLodLib(td.dataset.libRenameProj, td.dataset.libRenameElec));
          });
          dom.lodLibTableWrap.querySelectorAll('[data-lib-select-cell]').forEach(td => {
            td.addEventListener('click', () => {
              LodLibUIState.selectedCellKey = td.dataset.libSelectCell;
              LodLibUIState.selectedCellLabel = td.dataset.libSelectLabel || '';
              if (LodLibUIState.previewScope === 'all') LodLibUIState.previewScope = 'cell';
              renderLodLibModal();
            });
          });
          return;
        }

        // 明细列表视图
        const allSel = recs.length > 0 && recs.every(r => LodLibUIState.selectedIds.has(r.id));
        const rowsHtml = recs.map((r, i) => {
          const checked = LodLibUIState.selectedIds.has(r.id) ? 'checked' : '';
          const isSelected = r.cellKey === LodLibUIState.selectedCellKey && LodLibUIState.previewScope !== 'all';
          const sigDisp = Number.isFinite(r.effSigma)
            ? (r.isPreviewing ? `<span class="lod-orig-strike">${formatScientificNice(r.origSigma)}</span><strong style="color:#d97706;">${formatScientificNice(r.effSigma)}</strong>` : formatScientificNice(r.effSigma))
            : '--';
          const lodNmStr = Number.isFinite(r.effLodNm)
            ? (r.isPreviewing
              ? `<span class="lod-orig-strike">${escapeHtml(formatNmNice(r.lodNm))}</span><strong style="color:#d97706;">${escapeHtml(formatNmNice(r.effLodNm))}</strong><span class="lod-mul-tag">${formatPreviewMulNum(r.mul)}×</span>`
              : `<strong>${escapeHtml(formatNmNice(r.effLodNm))}</strong>`)
            : '<span style="color:#94a3b8;">--</span>';
          const loqStr = Number.isFinite(r.effLoq) ? `${formatScientificNice(r.effLoq)} ${escapeHtml(r.concUnit)}` : '--';
          let benchCol = '<span style="color:#94a3b8;">--</span>';
          if (r.bench && r.bench.valid) {
            const whoS = r.bench.whoRatio >= 1
              ? `<span class="lod-who-pass">优WHO ${r.bench.whoRatio.toFixed(1)}×</span>`
              : `<span class="lod-who-fail">超WHO ${(1 / r.bench.whoRatio).toFixed(1)}×</span>`;
            const rankS = r.bench.nLit > 0 ? `<span style="font-size:10px;color:#64748b;"> #${r.bench.rank}/${r.bench.nLit + 1}</span>` : '';
            benchCol = `<span class="lod-mini-grade g-${r.bench.grade}">${r.bench.grade}级</span>${whoS}${rankS}`;
          }
          const blankCol = r.hasBlankInProject
            ? `<span class="match-badge match-exact" title="当前工程已找到该电极空白曲线：${escapeHtml(r.activeBlankMeta.name)}">空白就绪(${r.activeBlankMeta.isOriginal ? '第1次' : `第${r.activeBlankMeta.runNo}次`})</span>`
            : '<span class="match-badge" style="background:#f1f5f9;color:#64748b;border:1px solid #cbd5e1;" title="当前打开的工程不含该电极空白曲线，仅可预演">无当前空白</span>';
          return `
            <tr class="${isSelected ? 'lod-cell-selected' : ''}" data-lib-row-select="${escapeHtml(r.cellKey)}" data-lib-row-label="${escapeHtml(`${r.electrode} · ${r.analyteLabel}`)}" style="cursor:pointer;">
              <td style="text-align:center;"><input type="checkbox" data-lib-chk="${escapeHtml(r.id)}" ${checked} /></td>
              <td>${i + 1}</td>
              <td style="font-size:11px;color:#475569;">${escapeHtml(r.projectName)}</td>
              <td data-lib-rename-proj="${escapeHtml(r.projectName)}" data-lib-rename-elec="${escapeHtml(r.electrode)}" style="cursor:pointer;" title="双击可改名或合并到已有电极"><strong>${escapeHtml(r.electrode)}</strong></td>
              <td><span class="match-badge match-bound">${escapeHtml(r.analyteLabel)}</span></td>
              <td style="font-size:11px;">${escapeHtml(r.datasetName)}</td>
              <td style="white-space:nowrap;">${escapeHtml(r.linearRange)}</td>
              <td style="font-family:Consolas,monospace;font-size:11px;">${formatScientificNice(Math.abs(r.slope || 0))}</td>
              <td style="font-family:Consolas,monospace;font-size:11px;color:${(r.r2 || 0) >= 0.99 ? '#15803d' : '#b45309'};">${Number(r.r2 || 0).toFixed(5)}</td>
              <td style="font-size:10.5px;color:#475569;white-space:nowrap;" title="${escapeHtml(r.sigmaName || '')}">${sigDisp}</td>
              <td style="white-space:nowrap;color:#6d28d9;">${lodNmStr}</td>
              <td style="white-space:nowrap;">${benchCol}</td>
              <td style="white-space:nowrap;">${blankCol}</td>
              <td style="white-space:nowrap;font-size:11px;">${loqStr}</td>
              <td style="white-space:nowrap;text-align:center;">
                <button class="btn btn-xs" data-lib-load="${escapeHtml(r.id)}" title="载入此记录到当前 LOD 画布">载入</button>
                <button class="btn btn-xs btn-danger" data-lib-del="${escapeHtml(r.id)}">删</button>
              </td>
            </tr>
          `;
        }).join('');
        dom.lodLibTableWrap.innerHTML = `
          <table class="bench-table">
            <thead>
              <tr>
                <th style="width:28px;text-align:center;"><input type="checkbox" id="chkLodLibAll" ${allSel ? 'checked' : ''} /></th>
                <th>#</th><th>来源大项目</th><th>电极材料</th><th>目标物</th><th>子项目</th><th>线性范围</th><th>斜率 S</th><th>R²</th><th>σ</th><th>LOD (nM)</th><th>分级 & WHO</th><th>空白源</th><th>LOQ</th><th style="text-align:center;">操作</th>
              </tr>
            </thead>
            <tbody>${rowsHtml}</tbody>
          </table>
        `;
        const chkAll = document.getElementById('chkLodLibAll');
        if (chkAll) {
          chkAll.addEventListener('change', () => {
            recs.forEach(r => { if (chkAll.checked) LodLibUIState.selectedIds.add(r.id); else LodLibUIState.selectedIds.delete(r.id); });
            renderLodLibModal();
          });
        }
        dom.lodLibTableWrap.querySelectorAll('[data-lib-chk]').forEach(chk => {
          chk.addEventListener('click', e => e.stopPropagation());
          chk.addEventListener('change', () => {
            const id = chk.dataset.libChk;
            if (chk.checked) LodLibUIState.selectedIds.add(id); else LodLibUIState.selectedIds.delete(id);
          });
        });
        dom.lodLibTableWrap.querySelectorAll('[data-lib-row-select]').forEach(tr => {
          tr.addEventListener('click', e => {
            if (e.target.closest('button, input')) return;
            LodLibUIState.selectedCellKey = tr.dataset.libRowSelect;
            LodLibUIState.selectedCellLabel = tr.dataset.libRowLabel || '';
            if (LodLibUIState.previewScope === 'all') LodLibUIState.previewScope = 'cell';
            renderLodLibModal();
          });
        });
        dom.lodLibTableWrap.querySelectorAll('[data-lib-load]').forEach(btn => {
          btn.addEventListener('click', e => {
            e.stopPropagation();
            const rec = AppState.savedLods.find(x => x.id === btn.dataset.libLoad);
            if (!rec) return;
            AppState.lodRows = (rec.rows || []).map(r => ({ uid: AppState.lodUidCounter++, enabled: r.enabled !== false, conc: Number(r.conc), group: r.group || rec.analyteLabel || '', yVal: Number(r.yVal), yStr: r.yStr || String(r.yVal), sd: (r.sd !== null && r.sd !== undefined) ? Number(r.sd) : NaN, n: r.n || 0, source: r.source || rec.name }));
            AppState.lodConcUnit = rec.concUnit || 'μM';
            AppState.lodFactor = Number(rec.factor) || 3;
            AppState.lodManualSigma = (rec.sigmaUsed !== null && rec.sigmaUsed !== undefined) ? Number(rec.sigmaUsed) : NaN;
            if (dom.txtConcUnit) dom.txtConcUnit.value = AppState.lodConcUnit;
            if (dom.selLodFactor) dom.selLodFactor.value = String(AppState.lodFactor);
            if (dom.numLodManualSigma) dom.numLodManualSigma.value = Number.isFinite(AppState.lodManualSigma) ? AppState.lodManualSigma : '';
            if (dom.lodLibModal) dom.lodLibModal.classList.remove('open');
            setWorkGroup('calc'); setMode('calc_lod'); switchRightTab('lod');
            refreshAll();
            setStatus(`已从全局 LOD 库载入「${rec.name}」（来源：${rec.projectName || '历史记录'}）。`);
          });
        });
        dom.lodLibTableWrap.querySelectorAll('[data-lib-del]').forEach(btn => {
          btn.addEventListener('click', e => {
            e.stopPropagation();
            const id = btn.dataset.libDel;
            AppState.savedLods = AppState.savedLods.filter(x => x.id !== id);
            LodLibUIState.selectedIds.delete(id);
            persistSavedLods(true);
            renderSavedLodLibrary();
            renderLodLibModal();
          });
        });
        dom.lodLibTableWrap.querySelectorAll('[data-lib-rename-elec]').forEach(td => {
          td.addEventListener('dblclick', e => {
            e.stopPropagation();
            renameElectrodeInLodLib(td.dataset.libRenameProj, td.dataset.libRenameElec);
          });
        });
      }

      function openLodLibModal() {
        // 清理可能被浏览器自动填充的筛选框，确保打开即显示全部记录
        if (dom.inpLodLibSearch) dom.inpLodLibSearch.value = '';
        if (dom.lodLibFeedbackBar) dom.lodLibFeedbackBar.style.display = 'none';
        AppState.savedLods = sanitizeAndDedupeSavedLods(AppState.savedLods);
        renderLodLibModal();
        if (dom.lodLibModal) dom.lodLibModal.classList.add('open');
      }

      function exportLodLibCompareXlsx() {
        const allFiltered = getFilteredLodLibRecords().map(enrichLodLibRecordWithPreview);
        const chosen = LodLibUIState.selectedIds.size > 0
          ? allFiltered.filter(r => LodLibUIState.selectedIds.has(r.id))
          : allFiltered;
        if (chosen.length === 0) { alert('当前没有可导出的 LOD 记录。'); return; }
        const hasPreview = chosen.some(r => r.isPreviewing);
        const includePreviewCols = hasPreview ? confirm('当前存在未落地的 σ 预演倍率。\n• 点「确定」：在 Excel 中同时附带预演对比列（预演倍率 / 预演LOD / 预演分级）\n• 点「取消」：仅导出已落盘的真实 LOD 数值') : false;
        const usedNames = new Set();

        // Sheet 1: 跨项目LOD明细对比（含文献分级、WHO 限值与来源空白批次）
        const s1Head = [[
          '序号', '来源大项目', '电极材料', '目标物', '子项目', '线性范围', '点数 N', '斜率 S', '截距 b', 'R²',
          '引用 σ 名称', '来源空白批次', 'σ 值', 'LOD (原单位)', '单位', 'LOD (nM)', 'LOQ', '文献分级', 'WHO 限值 (nM)', 'WHO 达标状态',
          ...(includePreviewCols ? ['预演倍率', '预演 LOD (nM)', '预演分级'] : []),
          '保存时间'
        ]];
        const s1Str = [], s1Num = [];
        chosen.forEach((r, idx) => {
          const sigN = Number.isFinite(r.origSigma) ? r.origSigma : NaN;
          const loqN = (r.loq !== null && r.loq !== undefined) ? Number(r.loq) : NaN;
          const ob = r.origBench;
          const gradeStr = (ob && ob.valid) ? `${ob.grade}级` : '--';
          const whoNm = (ob && Number.isFinite(ob.whoNm)) ? ob.whoNm : NaN;
          const whoStatus = (ob && ob.valid) ? (ob.whoRatio >= 1 ? `达标(优${ob.whoRatio.toFixed(1)}×)` : `超标(${(1 / ob.whoRatio).toFixed(1)}×)`) : '--';
          const blankTag = r.blankRunLabel || (r.activeBlankMeta ? (r.activeBlankMeta.isOriginal ? '原始空白(第1次)' : `第${r.activeBlankMeta.runNo}次空白`) : '');
          const preStr = includePreviewCols
            ? [formatPreviewMulNum(r.mul) + '×', Number.isFinite(r.effLodNm) ? String(Number(r.effLodNm.toPrecision(6))) : '', (r.bench && r.bench.valid) ? `${r.bench.grade}级` : '--']
            : [];
          const preNum = includePreviewCols ? [r.mul, r.effLodNm, NaN] : [];
          s1Str.push([
            String(idx + 1), r.projectName, r.electrode, r.analyteLabel, r.datasetName, r.linearRange, String(r.n || ''),
            String(r.slope ?? ''), String(r.intercept ?? ''), Number(r.r2 || 0).toFixed(6),
            r.sigmaName || '', blankTag, Number.isFinite(sigN) ? String(sigN) : '',
            Number.isFinite(r.lodVal) ? String(r.lodVal) : '', r.concUnit,
            Number.isFinite(r.lodNm) ? String(Number(r.lodNm.toPrecision(6))) : '',
            Number.isFinite(loqN) ? String(loqN) : '', gradeStr,
            Number.isFinite(whoNm) ? String(Number(whoNm.toPrecision(5))) : '', whoStatus,
            ...preStr,
            r.updatedAt || r.createdAt || ''
          ]);
          s1Num.push([
            idx + 1, NaN, NaN, NaN, NaN, NaN, Number(r.n) || NaN, Number(r.slope), Number(r.intercept), Number(r.r2),
            NaN, NaN, sigN, r.lodVal, NaN, r.lodNm, loqN, NaN, whoNm, NaN,
            ...preNum,
            NaN
          ]);
        });

        // Sheet 2: 电极×目标物矩阵透视
        const analytes = [...new Set(chosen.map(r => r.analyteLabel))];
        const rowMap = new Map();
        for (const r of chosen) {
          const rk = `${r.electrodeKey || getElectrodeCanonicalKey(r.electrode)}@@${r.projectName}`;
          if (!rowMap.has(rk)) rowMap.set(rk, { electrode: r.electrode, projectName: r.projectName, cells: new Map() });
          const cur = rowMap.get(rk).cells.get(r.analyteLabel);
          if (!cur || (Number.isFinite(r.lodNm) && (!Number.isFinite(cur.lodNm) || r.lodNm < cur.lodNm))) rowMap.get(rk).cells.set(r.analyteLabel, r);
        }
        const s2Head = [['电极材料', '来源大项目', ...analytes.map(a => `${a} LOD (nM)`)]];
        const s2Str = [], s2Num = [];
        for (const row of rowMap.values()) {
          const sr = [row.electrode, row.projectName], nr = [NaN, NaN];
          for (const an of analytes) {
            const c = row.cells.get(an);
            if (c && Number.isFinite(c.lodNm)) { sr.push(String(Number(c.lodNm.toPrecision(6)))); nr.push(c.lodNm); }
            else { sr.push(''); nr.push(NaN); }
          }
          s2Str.push(sr); s2Num.push(nr);
        }

        // Sheet 3: 各记录原始校准散点明细
        const s3Head = [['来源大项目', '电极材料', '目标物', '子项目', '参与拟合', '浓度 C', '单位', '响应均值 Y', '误差棒 ±SD', '来源']];
        const s3Str = [], s3Num = [];
        for (const r of chosen) {
          for (const pt of (r.rows || [])) {
            const cV = Number(pt.conc), yV = Number(pt.yVal), sdV = (pt.sd !== null && pt.sd !== undefined) ? Number(pt.sd) : NaN;
            s3Str.push([r.projectName, r.electrode, r.analyteLabel, r.datasetName, pt.enabled !== false ? '是' : '否', Number.isFinite(cV) ? String(cV) : '', r.concUnit, Number.isFinite(yV) ? String(yV) : '', Number.isFinite(sdV) ? String(sdV) : '', pt.source || '']);
            s3Num.push([NaN, NaN, NaN, NaN, NaN, cV, NaN, yV, sdV, NaN]);
          }
        }

        const sheets = [
          { name: sanitizeSheetName('跨项目LOD对比', usedNames), headerMatrix: s1Head, strMatrix: s1Str, numMatrix: s1Num },
          { name: sanitizeSheetName('电极目标矩阵(nM)', usedNames), headerMatrix: s2Head, strMatrix: s2Str, numMatrix: s2Num },
          { name: sanitizeSheetName('校准点原始明细', usedNames), headerMatrix: s3Head, strMatrix: s3Str, numMatrix: s3Num }
        ];
        const fname = `WK-DataProc_跨项目LOD对比库_${getTodayDateStr()}.xlsx`;
        triggerDownload(buildMultiSheetXlsxBlob(sheets), fname, `已导出跨项目 LOD 对比 Excel：${fname}（共 ${chosen.length} 条记录）。`);
      }

      function copyLodLibTable() {
        const allFiltered = getFilteredLodLibRecords();
        const chosen = LodLibUIState.selectedIds.size > 0
          ? allFiltered.filter(r => LodLibUIState.selectedIds.has(r.id))
          : allFiltered;
        if (chosen.length === 0) { alert('当前没有可复制的 LOD 记录。'); return; }
        let lines = [];
        if (LodLibUIState.view === 'matrix') {
          const analytes = [...new Set(chosen.map(r => r.analyteLabel))];
          const rowMap = new Map();
          for (const r of chosen) {
            const rk = `${r.electrodeKey || getElectrodeCanonicalKey(r.electrode)}@@${r.projectName}`;
            if (!rowMap.has(rk)) rowMap.set(rk, { electrode: r.electrode, projectName: r.projectName, cells: new Map() });
            rowMap.get(rk).cells.set(r.analyteLabel, r);
          }
          lines.push(['电极材料', '来源大项目', ...analytes.map(a => `${a} LOD (nM)`)].join('\t'));
          for (const row of rowMap.values()) {
            lines.push([row.electrode, row.projectName, ...analytes.map(a => {
              const c = row.cells.get(a);
              return (c && Number.isFinite(c.lodNm)) ? Number(c.lodNm.toPrecision(4)) : '--';
            })].join('\t'));
          }
        } else {
          lines.push(['来源大项目', '电极材料', '目标物', '线性范围', '斜率 S', 'R²', 'LOD (原单位)', 'LOD (nM)', 'LOQ'].join('\t'));
          for (const r of chosen) {
            lines.push([
              r.projectName, r.electrode, r.analyteLabel, r.linearRange,
              formatScientificNice(Math.abs(r.slope || 0)), Number(r.r2 || 0).toFixed(5),
              Number.isFinite(r.lodVal) ? `${formatScientificNice(r.lodVal)} ${r.concUnit}` : '--',
              Number.isFinite(r.lodNm) ? formatNmNice(r.lodNm) : '--',
              (r.loq !== null && Number.isFinite(Number(r.loq))) ? `${formatScientificNice(Number(r.loq))} ${r.concUnit}` : '--'
            ].join('\t'));
          }
        }
        copyToClipboard(lines.join('\r\n'), `已复制 ${chosen.length} 条 LOD 对比表（制表符分隔，可直接粘贴到 Excel / Word / Origin）。`);
      }

      // 绑定一键自动计算 LOD 与跨项目对比库弹窗事件
      if (dom.btnAutoCalcProjectLod) dom.btnAutoCalcProjectLod.addEventListener('click', openAutoLodModal);
      if (dom.btnTopLodLib) dom.btnTopLodLib.addEventListener('click', openLodLibModal);
      if (dom.btnOpenLodLibModal) dom.btnOpenLodLibModal.addEventListener('click', openLodLibModal);
      if (dom.btnAutoLodOpenLib) dom.btnAutoLodOpenLib.addEventListener('click', () => { if (dom.autoLodModal) dom.autoLodModal.classList.remove('open'); openLodLibModal(); });
      if (dom.btnCloseAutoLodModal) dom.btnCloseAutoLodModal.addEventListener('click', () => dom.autoLodModal.classList.remove('open'));
      if (dom.autoLodModal) dom.autoLodModal.addEventListener('click', e => { if (e.target === dom.autoLodModal) dom.autoLodModal.classList.remove('open'); });
      if (dom.btnCloseLodLibModal) dom.btnCloseLodLibModal.addEventListener('click', () => dom.lodLibModal.classList.remove('open'));
      if (dom.lodLibModal) dom.lodLibModal.addEventListener('click', e => { if (e.target === dom.lodLibModal) dom.lodLibModal.classList.remove('open'); });
      if (dom.chkAutoLodSelectAll) {
        dom.chkAutoLodSelectAll.addEventListener('change', () => {
          AutoLodState.items.forEach(it => { it.checked = dom.chkAutoLodSelectAll.checked; });
          renderAutoLodModal();
        });
      }
      if (dom.chkAutoLodIncludeRef) dom.chkAutoLodIncludeRef.addEventListener('change', () => { runAutoProjectLodScan(); renderAutoLodModal(); });
      if (dom.selAutoLodFactor) {
        dom.selAutoLodFactor.addEventListener('change', () => {
          AutoLodState.factor = Number(dom.selAutoLodFactor.value) || 3;
          AutoLodState.items.forEach(computeAutoLodItemMetrics);
          renderAutoLodModal();
        });
      }
      if (dom.btnRescanAutoLod) dom.btnRescanAutoLod.addEventListener('click', () => { runAutoProjectLodScan(); renderAutoLodModal(); setStatus('已重新扫描当前大项目全部子项目与 σ 库。'); });
      if (dom.btnAutoLodWriteBack) dom.btnAutoLodWriteBack.addEventListener('click', writeBackAutoLodToDatasets);
      if (dom.btnAutoLodExportXlsx) dom.btnAutoLodExportXlsx.addEventListener('click', exportAutoLodProcessXlsx);
      if (dom.btnAutoLodSaveToLib) dom.btnAutoLodSaveToLib.addEventListener('click', saveAutoLodToGlobalLibrary);

      if (dom.btnLodLibViewList) dom.btnLodLibViewList.addEventListener('click', () => { LodLibUIState.view = 'list'; renderLodLibModal(); });
      if (dom.btnLodLibViewMatrix) dom.btnLodLibViewMatrix.addEventListener('click', () => { LodLibUIState.view = 'matrix'; renderLodLibModal(); });
      if (dom.selLodLibAnalyte) dom.selLodLibAnalyte.addEventListener('change', renderLodLibModal);
      if (dom.selLodLibProject) dom.selLodLibProject.addEventListener('change', renderLodLibModal);
      if (dom.inpLodLibSearch) dom.inpLodLibSearch.addEventListener('input', renderLodLibModal);
      if (dom.btnLodLibResetFilter) {
        dom.btnLodLibResetFilter.addEventListener('click', () => {
          if (dom.selLodLibAnalyte) dom.selLodLibAnalyte.value = 'ALL';
          if (dom.selLodLibProject) dom.selLodLibProject.value = 'ALL';
          if (dom.inpLodLibSearch) dom.inpLodLibSearch.value = '';
          renderLodLibModal();
        });
      }
      if (dom.selLodLibSort) dom.selLodLibSort.addEventListener('change', renderLodLibModal);
      if (dom.selLodLibPreviewScope) {
        dom.selLodLibPreviewScope.addEventListener('change', () => {
          LodLibUIState.previewScope = dom.selLodLibPreviewScope.value || 'cell';
          renderLodLibModal();
        });
      }
      if (dom.rngLodLibPreviewMul) {
        dom.rngLodLibPreviewMul.addEventListener('input', () => applyLodLibPreviewMulInput(dom.rngLodLibPreviewMul.value));
      }
      if (dom.numLodLibPreviewMul) {
        dom.numLodLibPreviewMul.addEventListener('change', () => applyLodLibPreviewMulInput(dom.numLodLibPreviewMul.value));
        dom.numLodLibPreviewMul.addEventListener('keydown', e => {
          if (e.key === 'Enter') { e.preventDefault(); applyLodLibPreviewMulInput(dom.numLodLibPreviewMul.value); }
        });
      }
      if (dom.btnLodLibResetMul) {
        dom.btnLodLibResetMul.addEventListener('click', () => {
          LodLibUIState.cellMuls = {};
          LodLibUIState.globalMul = 1.0;
          renderLodLibModal();
          showLodLibFeedback('已将全部预演倍率重置为 1.00×。');
        });
      }
      if (dom.selLodLibTargetGrade) {
        dom.selLodLibTargetGrade.addEventListener('change', () => {
          LodLibUIState.targetGrade = dom.selLodLibTargetGrade.value || 'WHO';
          renderLodLibModal();
        });
      }
      if (dom.btnLodLibAutoMul) dom.btnLodLibAutoMul.addEventListener('click', autoReverseLodLibPreviewMul);
      if (dom.btnLodLibApplyBlank) dom.btnLodLibApplyBlank.addEventListener('click', executeLodLibApplyBlank);
      if (dom.btnLodLibBlankRuns) {
        dom.btnLodLibBlankRuns.addEventListener('click', () => {
          LodLibUIState.showBlankDrawer = !LodLibUIState.showBlankDrawer;
          renderLodLibBlankRunsDrawer();
        });
      }
      if (dom.btnLodLibCopyTable) dom.btnLodLibCopyTable.addEventListener('click', copyLodLibTable);
      if (dom.btnLodLibExportXlsx) dom.btnLodLibExportXlsx.addEventListener('click', exportLodLibCompareXlsx);
      if (dom.btnLodLibDeleteSelected) {
        dom.btnLodLibDeleteSelected.addEventListener('click', () => {
          if (LodLibUIState.selectedIds.size === 0) { alert('请先勾选要删除的记录。'); return; }
          if (!confirm(`确定删除选中的 ${LodLibUIState.selectedIds.size} 条 LOD 记录并同步云端吗？`)) return;
          AppState.savedLods = AppState.savedLods.filter(r => !LodLibUIState.selectedIds.has(r.id));
          LodLibUIState.selectedIds.clear();
          persistSavedLods(true);
          renderSavedLodLibrary();
          renderLodLibModal();
          setStatus('已删除选中的 LOD 库记录并推送云端同步。');
        });
      }
      if (dom.btnLodLibExportJson) {
        dom.btnLodLibExportJson.addEventListener('click', () => {
          triggerDownload(new Blob([JSON.stringify(AppState.savedLods, null, 2)], { type: 'application/json' }), `WK-DataProc_LOD_library_${getTodayDateStr()}.json`, '已导出全局 LOD 库 JSON 备份。');
        });
      }
      if (dom.btnLodLibImportJson && dom.lodLibJsonInput) {
        dom.btnLodLibImportJson.addEventListener('click', () => dom.lodLibJsonInput.click());
        dom.lodLibJsonInput.addEventListener('change', e => {
          const f = e.target.files[0]; e.target.value = ''; if (!f) return;
          readFileSmartText(f, text => {
            try {
              const arr = JSON.parse(text);
              if (!Array.isArray(arr)) throw new Error('格式非数组');
              const exist = new Set(AppState.savedLods.map(x => x.id));
              let added = 0;
              for (const it of arr) {
                if (it && it.name && !exist.has(it.id)) {
                  if (!it.id) it.id = `lod_imp_${Date.now()}_${added}`;
                  AppState.savedLods.push(it);
                  exist.add(it.id);
                  added++;
                }
              }
              persistSavedLods(false);
              renderSavedLodLibrary();
              renderLodLibModal();
              setStatus(`已导入 ${added} 条 LOD 库记录（库内共 ${AppState.savedLods.length} 条）。`);
            } catch (err) { alert(`导入 LOD 库失败：${err.message}`); }
          });
        });
      }
      dom.btnCopyLodOriginCols.addEventListener('click', () => {
        const valid = AppState.lodRows.filter(r => r.enabled && !Number.isNaN(r.conc) && !Number.isNaN(r.yVal));
        if (valid.length === 0) { alert('暂无有效 LOD 数据行。'); return; }
        const lines = [`C (${AppState.lodConcUnit})\tMean\tSD [yEr±]`];
        for (const r of valid) {
          lines.push(`${r.conc}\t${formatScientificNice(r.yVal)}\t${Number.isFinite(r.sd) ? formatScientificNice(r.sd) : ''}`);
        }
        copyToClipboard(lines.join('\r\n'), `已复制 ${valid.length} 行 Origin 3 列 (C / Mean / SD)，粘贴后设第3列为 Y Error 并画 Scatter → Linear Fit。`);
      });
      dom.btnCopyLodSummary.addEventListener('click', () => {
        const fit = AppState.lodFitResult; if (!fit) { alert('暂无有效拟合结果。'); return; }
        const sign = fit.intercept >= 0 ? '+' : '-';
        const txt = `Y = ${formatScientificNice(fit.slope)} C ${sign} ${formatScientificNice(Math.abs(fit.intercept))}, R² = ${fit.r2.toFixed(5)} (N = ${fit.n}), σ = ${formatScientificNice(fit.sigmaUsed)}, LOD = ${formatScientificNice(fit.lod)} ${AppState.lodConcUnit} (S/N = ${AppState.lodFactor}), LOQ = ${formatScientificNice(fit.loq)} ${AppState.lodConcUnit}`;
        copyToClipboard(txt, '已复制拟合方程与 LOD 计算结论。');
      });

      function updateHideAnnotationsBtn() {
        if (!dom.btnToggleAnnotations) return;
        const hidden = Boolean(AppState.hideAnnotations);
        dom.btnToggleAnnotations.textContent = hidden ? '显示标注' : '隐藏标注';
        dom.btnToggleAnnotations.classList.toggle('btn-primary', hidden);
      }
      dom.chkShowOrig.addEventListener('change', () => { AppState.showOrig = dom.chkShowOrig.checked; renderPlot(); });
      dom.chkShowPoints.addEventListener('change', () => { AppState.showPoints = dom.chkShowPoints.checked; renderPlot(); });
      dom.chkHighlightMod.addEventListener('change', () => { AppState.highlightMod = dom.chkHighlightMod.checked; renderPlot(); });
      dom.chkZoomXOnly.addEventListener('change', () => { AppState.zoomXOnly = dom.chkZoomXOnly.checked; });
      if (dom.btnCycleView) {
        dom.btnCycleView.addEventListener('click', () => {
          if (window.cycleCompareViewMode) window.cycleCompareViewMode();
        });
      }
      if (dom.rngCompareFade) {
        dom.rngCompareFade.addEventListener('input', () => {
          AppState.compareFadeOpacity = Number(dom.rngCompareFade.value);
          if (dom.lblCompareFade) dom.lblCompareFade.textContent = `${AppState.compareFadeOpacity}%`;
          renderPlot();
        });
      }
      if (dom.btnToggleAnnotations) {
        dom.btnToggleAnnotations.addEventListener('click', () => {
          AppState.hideAnnotations = !AppState.hideAnnotations;
          updateHideAnnotationsBtn();
          renderPlot();
          setStatus(AppState.hideAnnotations ? '已一键隐藏图上峰坐标等标注，显现干净曲线。' : '已恢复显示图上峰坐标等标注。');
        });
      }
      dom.btnResetView.addEventListener('click', () => { fitViewToData(); renderPlot(); });
      if (dom.btnQuickPan) {
        dom.btnQuickPan.addEventListener('click', () => {
          if (AppState.mode === 'pan') {
            setMode(_prevModeBeforePan || 'erase');
          } else {
            _prevModeBeforePan = AppState.mode;
            setMode('pan');
          }
        });
      }
      if (dom.btnZoomIn) dom.btnZoomIn.addEventListener('click', () => zoomViewByCenter(0.78));
      if (dom.btnZoomOut) dom.btnZoomOut.addEventListener('click', () => zoomViewByCenter(1.28));
      if (dom.btnQuickResetView) dom.btnQuickResetView.addEventListener('click', () => { fitViewToData(); renderPlot(); });

      // 右侧 4 标签切换与快捷复制
      [dom.tabDataTable, dom.tabStatTable, dom.tabSigmaTable, dom.tabLodTable, dom.tabErrBarTable].forEach(t => t.addEventListener('click', () => switchRightTab(t.dataset.rtab)));
      if (dom.plotViewTabs) {
        dom.plotViewTabs.querySelectorAll('[data-pview]').forEach(btn => btn.addEventListener('click', () => setPlotView(btn.dataset.pview, true)));
      }

      // 误差棒计算面板与表格事件 (v5.1.1 自动按曲线条件名归类平行组)
      dom.btnErrImportByGroup.addEventListener('click', () => {
        const sorted = getSortedPeakStats();
        if (sorted.length === 0) { alert('峰统计表为空：请先在「统计模式 → 框选寻峰」中框选各组曲线的峰值。'); return; }
        const distinctPeakGroups = new Set(sorted.map(st => st.groupName || `峰${st.groupOrder}`));
        const multiPeakGroup = distinctPeakGroups.size > 1;
        const groups = new Map();
        for (const st of sorted) {
          const ser = AppState.series[st.seriesIdx];
          const cond = ser ? extractConditionNameFromSeries(ser.name) : (st.groupName || `峰${st.groupOrder}`);
          const pGroup = st.groupName || `峰${st.groupOrder}`;
          const label = multiPeakGroup ? `${cond} (${pGroup})` : cond;
          const key = multiPeakGroup ? `${pGroup}__${cond}` : cond;
          if (!groups.has(key)) groups.set(key, { label, group: pGroup, cond, concNum: parseConcNumber(cond), vals: [], uids: [] });
          groups.get(key).vals.push(st.yVal);
          groups.get(key).uids.push(st.uid);
        }
        const gOrder = Array.from(distinctPeakGroups);
        const orderedEntries = Array.from(groups.values()).sort((a, b) => {
          const ga = gOrder.indexOf(a.group), gb = gOrder.indexOf(b.group);
          if (ga !== gb) return ga - gb;
          if (Number.isFinite(a.concNum) && Number.isFinite(b.concNum)) return a.concNum - b.concNum;
          return 0;
        });
        AppState.errBarRows = orderedEntries.map(g => ({
          uid: AppState.errBarUidCounter++, label: g.label, group: g.group, condLabel: g.cond, concNum: g.concNum,
          values: g.vals, statUids: g.uids, source: '峰统计自动归类'
        }));
        AppState.activeCalcGroup = 'ALL';
        switchRightTab('errbar');
        setStatus(multiPeakGroup
          ? `已按 ${gOrder.length} 个目标物分组导入 ${AppState.errBarRows.length} 组条件（组内已按浓度升序排列，各目标物独立分色绘制误差棒）。`
          : `已自动归类导入 ${AppState.errBarRows.length} 组条件至误差棒表（共 ${sorted.length} 个峰值），曲线变动时将自动联动更新。`);
        refreshAll();
      });
      dom.btnErrAppendAsRow.addEventListener('click', () => {
        const sorted = getSortedPeakStats();
        if (sorted.length === 0) { alert('当前数据集峰统计表为空，请先框选寻峰。'); return; }
        const curDs = AppState.datasets.find(d => d.id === AppState.activeDatasetId);
        const defName = (curDs && curDs.name) ? curDs.name : `条件${AppState.errBarRows.length + 1}`;
        const label = prompt(`将当前 ${sorted.length} 个寻峰结果作为同一条件的平行样本，请输入该条件/浓度名称：`, defName);
        if (!label || !label.trim()) return;
        AppState.errBarRows.push({ uid: AppState.errBarUidCounter++, label: label.trim(), values: sorted.map(st => st.yVal), statUids: sorted.map(st => st.uid), source: '峰统计追加' });
        switchRightTab('errbar');
        setStatus(`已将 ${sorted.length} 个平行峰值追加为条件「${label.trim()}」（已绑定自动联动更新）。`);
        refreshAll();
      });
      dom.btnPasteErrBarData.addEventListener('click', () => {
        AppState.pasteTarget = 'errbar';
        dom.pasteModalTitle.textContent = '粘贴平行实验峰值数据（每行：条件 平行1 平行2 平行3...）';
        dom.pasteModalHint.textContent = '支持从 Excel 直接复制宽表粘贴，每行第一列为条件/浓度，后面各列为多次平行峰值。';
        dom.rowPasteOverwrite.style.display = 'none';
        dom.pasteTextarea.value = '';
        dom.pasteModal.classList.add('open');
        dom.pasteTextarea.focus();
      });
      dom.selErrScale.addEventListener('change', () => {
        AppState.errBarScale = Number(dom.selErrScale.value) || 1;
        if (AppState.errBarScale === 1e6) { AppState.errBarYUnit = 'μA'; dom.txtErrYUnit.value = 'μA'; }
        else if (AppState.errBarScale === 1e3) { AppState.errBarYUnit = 'mA'; dom.txtErrYUnit.value = 'mA'; }
        else { AppState.errBarYUnit = 'A'; dom.txtErrYUnit.value = 'A'; }
        refreshAll();
      });
      dom.txtErrYUnit.addEventListener('input', () => { AppState.errBarYUnit = dom.txtErrYUnit.value.trim() || 'A'; renderErrBarLiveCard(); if (AppState.rightTab === 'errbar') renderErrBarTable(); renderPlot(); });
      const copyOrigin3Cols = () => {
        if (AppState.errBarRows.length === 0) { alert('当前没有误差棒数据。'); return; }
        const m = buildErrBarOriginMatrix();
        copyToClipboard([...m.headerMatrix.map(r => r.join('\t')), ...m.strMatrix.map(r => r.join('\t'))].join('\r\n'), '已复制 Origin 绘图 3 列（X / Mean / SD），粘入 Origin 设第3列为 Y Error 即可画误差棒。');
      };
      dom.btnCopyOriginErrCols.addEventListener('click', copyOrigin3Cols);
      dom.btnCopyErrOrigin.addEventListener('click', copyOrigin3Cols);
      dom.btnCopyErrFull.addEventListener('click', () => {
        if (AppState.errBarRows.length === 0) { alert('当前没有误差棒数据。'); return; }
        const m = buildErrBarMatrix();
        copyToClipboard([...m.headerMatrix.map(r => r.join('\t')), ...m.strMatrix.map(r => r.join('\t'))].join('\r\n'), '已复制完整误差棒数据表（含各平行峰值、Mean、SD、RSD%）。');
      });
      dom.btnClearErrBarRows.addEventListener('click', () => { AppState.errBarRows = []; refreshAll(); });
      dom.btnAddErrRow.addEventListener('click', () => {
        const repCnt = Math.max(3, ...AppState.errBarRows.map(r => (r.values || []).length));
        AppState.errBarRows.push({ uid: AppState.errBarUidCounter++, label: `条件${AppState.errBarRows.length + 1}`, values: Array(repCnt).fill(NaN), source: '手动' });
        refreshAll();
      });
      dom.dataTableBody.addEventListener('change', e => {
        if (e.target.dataset.errLabel) {
          const uid = Number(e.target.dataset.errLabel);
          const row = AppState.errBarRows.find(r => r.uid === uid);
          if (row) { row.label = e.target.value; renderErrBarLiveCard(); renderPlot(); }
        } else if (e.target.dataset.errVal) {
          const uid = Number(e.target.dataset.errVal), k = Number(e.target.dataset.errK);
          const row = AppState.errBarRows.find(r => r.uid === uid);
          if (row) {
            const v = e.target.value.trim() === '' ? NaN : Number(e.target.value) / (Number(AppState.errBarScale) || 1);
            while (row.values.length <= k) row.values.push(NaN);
            row.values[k] = v;
            if (Array.isArray(row.statUids)) row.statUids[k] = null;
            syncStatsWithCurves(); recomputeLodFit();
            renderErrBarLiveCard(); renderErrBarTable(); renderPlot();
          }
        }
      });
      dom.dataTableBody.addEventListener('click', e => {
        const delErr = e.target.closest('[data-err-del]');
        if (delErr) {
          const uid = Number(delErr.dataset.errDel);
          AppState.errBarRows = AppState.errBarRows.filter(r => r.uid !== uid);
          refreshAll();
        }
      });
      dom.chkShowOrigCols.addEventListener('change', () => { AppState.showOrigCols = dom.chkShowOrigCols.checked; AppState.selectedTableCols.clear(); AppState.tableCellSel = null; renderDataTable(); });
      dom.chkShowEditCols.addEventListener('change', () => { AppState.showEditCols = dom.chkShowEditCols.checked; AppState.selectedTableCols.clear(); AppState.tableCellSel = null; renderDataTable(); });
      dom.chkOnlyModified.addEventListener('change', () => { AppState.onlyModifiedRows = dom.chkOnlyModified.checked; renderDataTable(); });
      if (dom.btnTblAddRow) {
        dom.btnTblAddRow.addEventListener('click', e => {
          if (e.shiftKey) {
            const inp = prompt('请输入要新增的数据行数（1–500）：', '5');
            if (inp === null) return;
            const cnt = Math.floor(Number(inp));
            if (!Number.isFinite(cnt) || cnt < 1) { alert('请输入有效正整数。'); return; }
            addTableRows(cnt);
          } else {
            addTableRows(1);
          }
        });
      }
      if (dom.btnTblCopy) dom.btnTblCopy.addEventListener('click', () => copyTableSelection());
      if (dom.btnTblPaste) dom.btnTblPaste.addEventListener('click', () => pasteTableSelection());
      if (dom.btnTblDelete) dom.btnTblDelete.addEventListener('click', () => deleteTableSelection());
      dom.btnCopyStatTable.addEventListener('click', () => { const m = buildStatsMatrix(); copyToClipboard([...m.headerMatrix.map(r => r.join('\t')), ...m.strMatrix.map(r => r.join('\t'))].join('\r\n'), '已复制完整峰统计表。'); });
      dom.btnCopySigmaTable.addEventListener('click', () => { const m = buildSigmaMatrix(); copyToClipboard([...m.headerMatrix.map(r => r.join('\t')), ...m.strMatrix.map(r => r.join('\t'))].join('\r\n'), '已复制完整 σ 计算表。'); });
      dom.btnCopyLodTable.addEventListener('click', () => { const m = buildLodMatrix(); copyToClipboard([...m.headerMatrix.map(r => r.join('\t')), ...m.strMatrix.map(r => r.join('\t'))].join('\r\n'), '已复制完整 LOD 计算表。'); });
      dom.btnAddLodRow.addEventListener('click', () => { AppState.lodRows.push({ uid: AppState.lodUidCounter++, enabled: true, conc: NaN, yVal: NaN, yStr: '', source: '手动' }); refreshAll(); });

      // 表头选列 & 右键菜单
      dom.dataTableHead.addEventListener('click', e => {
        const gTh = e.target.closest('th[data-gidx]');
        if (gTh) {
          const sIdx = Number(gTh.dataset.gidx); if (!e.ctrlKey && !e.metaKey) AppState.selectedTableCols.clear();
          AppState.selectedTableRows.clear(); AppState.tableCellSel = null;
          AppState.tableCols.forEach((tc, ci) => { if (tc.sIdx === sIdx) AppState.selectedTableCols.add(ci); });
          renderDataTable(); return;
        }
        const th = e.target.closest('th[data-tcol]'); if (!th) return;
        AppState.selectedTableRows.clear(); AppState.tableCellSel = null;
        const total = AppState.tableCols.length;
        if (th.dataset.tcol === 'all') {
          if (AppState.selectedTableCols.size === total) AppState.selectedTableCols.clear();
          else for (let c = 0; c < total; c++) AppState.selectedTableCols.add(c);
          AppState.lastClickedTableCol = -1; renderDataTable(); return;
        }
        const col = Number(th.dataset.tcol);
        if (e.shiftKey && AppState.lastClickedTableCol >= 0) {
          const a = Math.min(AppState.lastClickedTableCol, col), b = Math.max(AppState.lastClickedTableCol, col);
          if (!e.ctrlKey && !e.metaKey) AppState.selectedTableCols.clear();
          for (let c = a; c <= b; c++) AppState.selectedTableCols.add(c);
        } else if (e.ctrlKey || e.metaKey) {
          if (AppState.selectedTableCols.has(col)) AppState.selectedTableCols.delete(col); else AppState.selectedTableCols.add(col);
          AppState.lastClickedTableCol = col;
        } else {
          if (AppState.selectedTableCols.size === 1 && AppState.selectedTableCols.has(col)) AppState.selectedTableCols.clear();
          else { AppState.selectedTableCols.clear(); AppState.selectedTableCols.add(col); }
          AppState.lastClickedTableCol = col;
        }
        renderDataTable();
      });
      dom.dataTableHead.addEventListener('dblclick', e => {
        const th = e.target.closest('th[data-tcol]'); if (!th || th.dataset.tcol === 'all') return;
        const col = Number(th.dataset.tcol); AppState.selectedTableCols.clear(); AppState.selectedTableCols.add(col);
        renderDataTable(); copyTableCols([col], true);
      });
      dom.dataTableHead.addEventListener('contextmenu', e => {
        const th = e.target.closest('th[data-tcol], th[data-gidx]'); if (!th) return;
        e.preventDefault(); closeAllPopups();
        if (th.dataset.gidx !== undefined) {
          const sIdx = Number(th.dataset.gidx); AppState.selectedTableCols.clear();
          AppState.tableCols.forEach((tc, ci) => { if (tc.sIdx === sIdx) AppState.selectedTableCols.add(ci); });
          AppState.ctxTargetTableCol = AppState.tableCols.findIndex(tc => tc.sIdx === sIdx); renderDataTable();
        } else if (th.dataset.tcol !== 'all') {
          const col = Number(th.dataset.tcol); AppState.ctxTargetTableCol = col;
          if (!AppState.selectedTableCols.has(col)) { AppState.selectedTableCols.clear(); AppState.selectedTableCols.add(col); AppState.lastClickedTableCol = col; renderDataTable(); }
        }
        const isDataTab = AppState.rightTab === 'data';
        const hasEditCol = isDataTab && Array.from(AppState.selectedTableCols).some(ci => AppState.tableCols[ci] && !AppState.tableCols[ci].isOrig);
        dom.ctxPasteCol.style.display = isDataTab ? '' : 'none'; dom.ctxCutResetCol.style.display = isDataTab ? '' : 'none';
        dom.ctxEditSep.style.display = isDataTab ? '' : 'none'; dom.ctxSelectGroup.style.display = isDataTab ? '' : 'none';
        dom.ctxPasteCol.disabled = !hasEditCol; dom.ctxCutResetCol.disabled = !hasEditCol;
        const menu = dom.colCtxMenu; menu.classList.add('open');
        menu.style.left = `${Math.min(e.clientX, window.innerWidth - menu.offsetWidth - 6)}px`;
        menu.style.top = `${Math.min(e.clientY, window.innerHeight - menu.offsetHeight - 6)}px`;
      });

      dom.ctxCopyWithHeader.addEventListener('click', () => copyTableCols(AppState.selectedTableCols, true));
      dom.ctxCopyValuesOnly.addEventListener('click', () => copyTableCols(AppState.selectedTableCols, false));
      dom.ctxPasteCol.addEventListener('click', pasteIntoSelectedEditCol);
      dom.ctxCutResetCol.addEventListener('click', cutAndResetSelectedCols);
      dom.ctxSelectGroup.addEventListener('click', () => {
        const tc = AppState.tableCols[AppState.ctxTargetTableCol]; if (!tc) return;
        AppState.selectedTableCols.clear(); AppState.tableCols.forEach((c, ci) => { if (c.sIdx === tc.sIdx) AppState.selectedTableCols.add(ci); }); renderDataTable();
      });
      dom.ctxSelectAllCols.addEventListener('click', () => { for (let c = 0; c < AppState.tableCols.length; c++) AppState.selectedTableCols.add(c); renderDataTable(); });
      dom.ctxClearSel.addEventListener('click', () => { AppState.selectedTableCols.clear(); renderDataTable(); });

      window.addEventListener('keydown', e => {
        if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 's') {
          e.preventDefault();
          saveProjectFile(false);
          return;
        }
        if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'c') {
          if (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA') return;
          const selText = window.getSelection ? window.getSelection().toString() : '';
          if (!selText && AppState.rightTab === 'data' && (AppState.tableCellSel || AppState.selectedTableRows.size > 0 || AppState.selectedTableCols.size > 0)) {
            e.preventDefault(); copyTableSelection();
          } else if (!selText && AppState.selectedTableCols.size > 0) {
            e.preventDefault(); copyTableCols(AppState.selectedTableCols, true);
          }
        }
        if (e.key === 'Delete' && !e.ctrlKey && !e.metaKey && !e.altKey) {
          if (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA') return;
          if (AppState.rightTab === 'data' && (AppState.selectedTableRows.size > 0 || AppState.tableCellSel || AppState.selectedTableCols.size > 0)) {
            e.preventDefault(); deleteTableSelection();
          }
        }
      });

      window.addEventListener('paste', e => {
        if (e.target && (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA')) return;
        if (AppState.rightTab !== 'data') return;
        if (!AppState.tableCellSel && AppState.selectedTableRows.size === 0 && AppState.selectedTableCols.size === 0) return;
        const clipText = e.clipboardData && e.clipboardData.getData('text');
        if (!clipText || !clipText.trim()) return;
        e.preventDefault();
        pasteTableSelection(clipText);
      });

      // 全局底层输入确认架构（v6.6.8）：所有单行/数值输入框按 Enter 默认立即提交生效
      const ENTER_SUBMIT_BTN_MAP = {
        numPeakShiftX: 'btnApplyPeakShift',
        numMoveDx: 'btnApplyMove',
        numMoveDy: 'btnApplyMove',
        numBrushTargetPeakY: 'btnApplyBrushTargetY',
        numTargetBaseY: 'btnAlignBaseY',
        numBlTargetY: 'btnApplyBaseline'
      };
      document.addEventListener('keydown', e => {
        if (e.key !== 'Enter' || e.isComposing || e.ctrlKey || e.metaKey || e.altKey) return;
        const el = e.target;
        if (!el || el.tagName !== 'INPUT') return;
        const type = (el.type || 'text').toLowerCase();
        if (['button', 'submit', 'reset', 'checkbox', 'radio', 'file', 'range', 'color', 'hidden', 'image'].includes(type)) return;
        if (el.readOnly || el.disabled) return;
        e.preventDefault();
        el.dispatchEvent(new Event('input', { bubbles: true }));
        el.dispatchEvent(new Event('change', { bubbles: true }));
        const mappedBtnId = el.id ? ENTER_SUBMIT_BTN_MAP[el.id] : '';
        if (mappedBtnId) {
          const btn = document.getElementById(mappedBtnId);
          if (btn && !btn.disabled && btn.offsetParent !== null) btn.click();
        } else {
          const modal = el.closest('.modal-backdrop.open, .modal-overlay.show, .modal-box');
          if (modal) {
            const primaryBtn = modal.querySelector('.modal-actions .btn-primary, .modal-footer .btn-primary, .btn-primary[data-enter-confirm]');
            if (primaryBtn && !primaryBtn.disabled && primaryBtn.offsetParent !== null) primaryBtn.click();
          }
        }
        el.blur();
      });

      // 表格内交互（统计表重选/删、σ表删、LOD表勾选/编辑/删、曲线表双击手改）
      dom.dataTableBody.addEventListener('click', e => {
        const delStat = e.target.closest('[data-stat-del]');
        if (delStat) { const uid = Number(delStat.dataset.statDel); AppState.peakStats = AppState.peakStats.filter(r => r.uid !== uid); if (AppState.editingStatUid === uid) AppState.editingStatUid = null; refreshAll(); return; }
        const repick = e.target.closest('[data-stat-repick]');
        if (repick) {
          const uid = Number(repick.dataset.statRepick), rec = AppState.peakStats.find(r => r.uid === uid); if (!rec) return;
          AppState.editingStatUid = uid; AppState.activeSeriesIdx = rec.seriesIdx; setWorkGroup('stat'); setMode('stat_pick');
          setStatus(`请在图上点击「${AppState.series[rec.seriesIdx].name}」上的正确峰点。`); refreshAll(); return;
        }
        const delSigma = e.target.closest('[data-sigma-del]');
        if (delSigma) { const uid = Number(delSigma.dataset.sigmaDel); AppState.sigmaPoints = AppState.sigmaPoints.filter(p => p.uid !== uid); refreshAll(); return; }
        const delLod = e.target.closest('[data-lod-del]');
        if (delLod) { const uid = Number(delLod.dataset.lodDel); AppState.lodRows = AppState.lodRows.filter(r => r.uid !== uid); refreshAll(); return; }
        // 点击曲线数据表某行/行号/单元格：支持行号多选与画布点高亮
        if (AppState.rightTab === 'data') {
          const tdIdx = e.target.closest('td.td-idx[data-idx-row]');
          if (tdIdx) {
            const rNum = Number(tdIdx.dataset.idxRow);
            AppState.selectedTableCols.clear();
            AppState.tableCellSel = null;
            if (e.shiftKey && AppState.lastClickedTableRow >= 0) {
              const a = Math.min(AppState.lastClickedTableRow, rNum), b = Math.max(AppState.lastClickedTableRow, rNum);
              if (!e.ctrlKey && !e.metaKey) AppState.selectedTableRows.clear();
              for (let r = a; r <= b; r++) AppState.selectedTableRows.add(r);
            } else if (e.ctrlKey || e.metaKey) {
              if (AppState.selectedTableRows.has(rNum)) AppState.selectedTableRows.delete(rNum);
              else AppState.selectedTableRows.add(rNum);
              AppState.lastClickedTableRow = rNum;
            } else {
              if (AppState.selectedTableRows.size === 1 && AppState.selectedTableRows.has(rNum)) AppState.selectedTableRows.clear();
              else { AppState.selectedTableRows.clear(); AppState.selectedTableRows.add(rNum); }
              AppState.lastClickedTableRow = rNum;
            }
            AppState.selectedTableRow = rNum;
            renderDataTable(); renderPlot(); return;
          }
          const tdCell = e.target.closest('td[data-trow][data-tcol]');
          if (tdCell) {
            AppState.selectedTableRow = Number(tdCell.dataset.trow);
            const sIdx = Number(tdCell.dataset.sidx);
            if (Number.isFinite(sIdx) && sIdx >= 0 && sIdx < AppState.series.length) AppState.activeSeriesIdx = sIdx;
            renderPlot();
          }
        }
      });

      // 曲线数据表鼠标拖选单元格区域 (v6.10.0)
      dom.dataTableBody.addEventListener('mousedown', e => {
        if (AppState.rightTab !== 'data' || e.button !== 0) return;
        const td = e.target.closest('td[data-trow][data-tcol]');
        if (!td) return;
        const r = Number(td.dataset.trow), c = Number(td.dataset.tcol);
        AppState.selectedTableCols.clear();
        AppState.selectedTableRows.clear();
        if (e.shiftKey && AppState.tableDragAnchor) {
          AppState.tableCellSel = { r1: AppState.tableDragAnchor.r, c1: AppState.tableDragAnchor.c, r2: r, c2: c };
        } else {
          AppState.tableDragAnchor = { r, c };
          AppState.tableCellSel = { r1: r, c1: c, r2: r, c2: c };
          AppState.isDraggingTableCells = true;
        }
        applyTableCellSelVisuals();
      });
      dom.dataTableBody.addEventListener('mousemove', e => {
        if (!AppState.isDraggingTableCells || AppState.rightTab !== 'data' || !AppState.tableDragAnchor) return;
        const td = e.target.closest('td[data-trow][data-tcol]');
        if (!td) return;
        const r = Number(td.dataset.trow), c = Number(td.dataset.tcol);
        if (!AppState.tableCellSel || AppState.tableCellSel.r2 !== r || AppState.tableCellSel.c2 !== c) {
          AppState.tableCellSel = { r1: AppState.tableDragAnchor.r, c1: AppState.tableDragAnchor.c, r2: r, c2: c };
          applyTableCellSelVisuals();
        }
      });
      window.addEventListener('mouseup', () => { AppState.isDraggingTableCells = false; });

      dom.dataTableBody.addEventListener('change', e => {
        const enChk = e.target.closest('[data-lod-en]');
        if (enChk) {
          const row = AppState.lodRows.find(r => r.uid === Number(enChk.dataset.lodEn));
          if (row) { row.enabled = enChk.checked; recomputeLodFit(); renderPlot(); renderDataTable(); }
          return;
        }
        const cInp = e.target.closest('[data-lod-c]');
        if (cInp) {
          const row = AppState.lodRows.find(r => r.uid === Number(cInp.dataset.lodC));
          if (row) { row.conc = cInp.value === '' ? NaN : Number(cInp.value); recomputeLodFit(); renderPlot(); renderDataTable(); }
          return;
        }
        const yInp = e.target.closest('[data-lod-y]');
        if (yInp) {
          const row = AppState.lodRows.find(r => r.uid === Number(yInp.dataset.lodY));
          if (row) { row.yStr = yInp.value.trim(); row.yVal = isNumericToken(row.yStr) ? Number(row.yStr) : NaN; recomputeLodFit(); renderPlot(); renderDataTable(); }
          return;
        }
        const sdInp = e.target.closest('[data-lod-sd]');
        if (sdInp) {
          const row = AppState.lodRows.find(r => r.uid === Number(sdInp.dataset.lodSd));
          if (row) { const t = sdInp.value.trim(); row.sd = (t !== '' && isNumericToken(t)) ? Math.max(0, Number(t)) : NaN; renderPlot(); }
        }
      });

      dom.dataTableBody.addEventListener('dblclick', e => {
        const td = e.target.closest('td.td-edit'); if (!td) return;
        const r = Number(td.dataset.row), sIdx = Number(td.dataset.sidx), axis = td.dataset.axis, s = AppState.series[sIdx];
        const input = prompt(`修改「${s.name}」第 #${r + 1} 行的 ${axis.toUpperCase()} 值：`, getFormattedSeriesVal(s, r, axis));
        if (input === null) return; const val = Number(input.trim()); if (Number.isNaN(val)) { alert('请输入有效数字'); return; }
        pushHistory(`手改 ${s.name} #${r + 1}`, sIdx);
        if (axis === 'x') s.curX[r] = val; else s.curY[r] = val;
        AppState.activeSeriesIdx = sIdx; refreshAll();
      });

      window.addEventListener('resize', () => renderPlot());

      // 自动记忆所有个人习惯参数（任意输入框/滑块/复选框/平铺模式按钮变更后防抖落盘并触发云同步）
      let prefSaveTimer = null;
      const schedulePrefSave = () => {
        if (prefSaveTimer) clearTimeout(prefSaveTimer);
        prefSaveTimer = setTimeout(() => saveUserPreferences(true), 350);
      };
      const onPrefControlChange = e => {
        if (!e.target || e.target.id === 'txtGitHubToken' || e.target.id === 'pasteTextarea') return;
        schedulePrefSave();
      };
      const onPrefButtonClick = e => {
        const btn = e.target && e.target.closest('button');
        if (!btn) return;
        if (btn.classList.contains('submode-btn') || btn.id === 'btnToggleAnnotations' || btn.id === 'btnPeakSymReseed' || btn.id === 'btnPeakSymReset' || btn.hasAttribute('data-lod-drag-mode') || btn.id === 'btnSplitTogglePiecewise') {
          schedulePrefSave();
        }
      };
      dom.sidebarLeft.addEventListener('change', onPrefControlChange);
      dom.sidebarRight.addEventListener('change', onPrefControlChange);
      dom.sidebarLeft.addEventListener('click', onPrefButtonClick);
      if (dom.splitLodPane) dom.splitLodPane.addEventListener('click', onPrefButtonClick);

      // GitHub 私有 Gist 云同步菜单与弹窗交互 (v5.0)
      dom.miCloudLogin.addEventListener('click', () => {
        updateCloudUI();
        dom.txtGitHubToken.value = AppState.cloudAuth.token || '';
        dom.cloudSyncSpinner.textContent = '';
        dom.cloudAuthModal.classList.add('open');
      });
      dom.btnCancelCloudAuth.addEventListener('click', () => dom.cloudAuthModal.classList.remove('open'));
      if (dom.btnCloudPullNow) {
        dom.btnCloudPullNow.addEventListener('click', async () => {
          dom.cloudSyncSpinner.textContent = '正在从云端拉取...';
          await syncCloudNow('pull', false);
          dom.cloudSyncSpinner.textContent = '已从云端拉取并应用';
        });
      }
      dom.btnConfirmCloudLogin.addEventListener('click', async () => {
        const token = dom.txtGitHubToken.value.trim();
        if (!token) { alert('请粘贴 GitHub Personal Access Token（勾选 gist 权限）。'); return; }
        if (AppState.cloudAuth && AppState.cloudAuth.token === token && AppState.cloudAuth.user) {
          saveUserPreferences(false);
          dom.cloudSyncSpinner.textContent = '正在同步...';
          await syncCloudNow('merge', false);
          dom.cloudSyncSpinner.textContent = '已同步';
        } else {
          await loginWithGitHubToken(token);
        }
      });
      dom.miCloudSyncNow.addEventListener('click', () => syncCloudNow('merge', false));
      dom.miCloudPush.addEventListener('click', () => syncCloudNow('push', false));
      dom.miCloudPull.addEventListener('click', () => syncCloudNow('pull', false));
      dom.miCloudLogout.addEventListener('click', () => {
        if (!confirm('确认退出云同步登录？（本地已保存的 σ、LOD 与个人设置不会删除）')) return;
        AppState.cloudAuth = { token: '', user: '', gistId: '', lastSyncAt: '' };
        persistCloudAuth();
        updateCloudUI();
        setStatus('已退出云同步登录。');
      });
    }

