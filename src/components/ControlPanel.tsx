import { useState } from 'react';
import { useFarmStore } from '@/store/farmStore';
import {
  Thermometer,
  Droplets,
  Zap,
  Clock,
  Settings,
  AlertTriangle,
  BarChart3,
  Download,
  Play,
  ChevronDown,
  ChevronUp,
} from 'lucide-react';

export default function ControlPanel() {
  const {
    cages,
    selectedCageId,
    selectCage,
    config,
    updateThresholds,
    feedCage,
    feedRow,
    robot,
    setRobotTarget,
    setRobotMoving,
    setRobotFeeding,
  } = useFarmStore();

  const [activeTab, setActiveTab] = useState<'control' | 'alert' | 'report' | 'schedule'>('control');
  const [tempMin, setTempMin] = useState(config.tempThreshold.min);
  const [tempMax, setTempMax] = useState(config.tempThreshold.max);
  const [humMin, setHumMin] = useState(config.humidityThreshold.min);
  const [humMax, setHumMax] = useState(config.humidityThreshold.max);
  const [expandedLayers, setExpandedLayers] = useState<number[]>([0, 1, 2]);

  const selectedCage = cages.find((c) => c.id === selectedCageId);

  const handleFeedSingle = () => {
    if (!selectedCageId) return;
    setRobotTarget(selectedCageId);
    setRobotMoving(true);
    setTimeout(() => {
      setRobotMoving(false);
      setRobotFeeding(true);
      feedCage(selectedCageId);
      if ((window as any).startFeedAnimation) {
        (window as any).startFeedAnimation(selectedCageId);
      }
      setTimeout(() => {
        setRobotFeeding(false);
      }, 2000);
    }, 1500);
  };

  const handleFeedRow = (layer: number) => {
    const firstCage = cages.find((c) => c.layer === layer);
    if (firstCage) {
      setRobotTarget(firstCage.id);
      setRobotMoving(true);
      setTimeout(() => {
        setRobotMoving(false);
        setRobotFeeding(true);
        feedRow(layer);
        if ((window as any).startFeedAnimation) {
          (window as any).startFeedAnimation(firstCage.id);
        }
        setTimeout(() => {
          setRobotFeeding(false);
        }, 2000);
      }, 1500);
    }
  };

  const handleSaveThresholds = () => {
    updateThresholds(
      { min: tempMin, max: tempMax },
      { min: humMin, max: humMax }
    );
  };

  const toggleLayer = (layer: number) => {
    setExpandedLayers((prev) =>
      prev.includes(layer) ? prev.filter((l) => l !== layer) : [...prev, layer]
    );
  };

  const alertCages = cages.filter((c) => c.isAlert);

  const tabs = [
    { id: 'control' as const, label: '控制面板', icon: Settings, badge: 0 },
    { id: 'alert' as const, label: '告警列表', icon: AlertTriangle, badge: alertCages.length },
    { id: 'report' as const, label: '数据统计', icon: BarChart3, badge: 0 },
    { id: 'schedule' as const, label: '定时任务', icon: Clock, badge: 0 },
  ];

  return (
    <div className="w-80 bg-slate-900/95 border-l border-slate-700 flex flex-col h-full backdrop-blur-sm">
      <div className="p-4 border-b border-slate-700">
        <h2 className="text-lg font-bold text-blue-400 font-mono tracking-wider">
          养殖监控系统
        </h2>
        <p className="text-xs text-slate-400 mt-1">自动化立体养殖场</p>
      </div>

      <div className="flex border-b border-slate-700">
        {tabs.map((tab) => (
          <button
            key={tab.id}
            onClick={() => setActiveTab(tab.id)}
            className={`flex-1 py-2 px-1 text-xs flex flex-col items-center gap-1 transition-colors ${
              activeTab === tab.id
                ? 'text-blue-400 border-b-2 border-blue-400 bg-blue-500/10'
                : 'text-slate-400 hover:text-slate-300 hover:bg-slate-800/50'
            }`}
          >
            <tab.icon size={16} />
            <span className="relative">
              {tab.label}
              {tab.badge && tab.badge > 0 && (
                <span className="absolute -top-1 -right-4 bg-red-500 text-white text-[10px] w-4 h-4 rounded-full flex items-center justify-center">
                  {tab.badge}
                </span>
              )}
            </span>
          </button>
        ))}
      </div>

      <div className="flex-1 overflow-y-auto p-4">
        {activeTab === 'control' && (
          <div className="space-y-4">
            <div className="bg-slate-800/50 rounded-lg p-3 border border-slate-700">
              <h3 className="text-sm font-semibold text-slate-200 mb-3 flex items-center gap-2">
                <Zap size={14} className="text-yellow-400" />
                机器人状态
              </h3>
              <div className="grid grid-cols-2 gap-2 text-xs">
                <div className="bg-slate-900/50 rounded p-2">
                  <span className="text-slate-400">状态</span>
                  <p className={`font-mono font-bold ${
                    robot.isMoving ? 'text-yellow-400' :
                    robot.isFeeding ? 'text-green-400' : 'text-slate-300'
                  }`}>
                    {robot.isMoving ? '移动中' : robot.isFeeding ? '投料中' : '待机'}
                  </p>
                </div>
                <div className="bg-slate-900/50 rounded p-2">
                  <span className="text-slate-400">目标</span>
                  <p className="font-mono text-blue-400">
                    {robot.targetCageId || '无'}
                  </p>
                </div>
              </div>
            </div>

            {selectedCage && (
              <div className="bg-slate-800/50 rounded-lg p-3 border border-blue-500/30">
                <h3 className="text-sm font-semibold text-blue-400 mb-2">
                  当前选中: {selectedCage.id}
                </h3>
                <div className="grid grid-cols-2 gap-2 text-xs mb-3">
                  <div className="flex items-center gap-2 bg-slate-900/50 rounded p-2">
                    <Thermometer size={14} className="text-orange-400" />
                    <div>
                      <span className="text-slate-400">温度</span>
                      <p className="font-mono font-bold text-orange-400">
                        {selectedCage.temperature.toFixed(1)}°C
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2 bg-slate-900/50 rounded p-2">
                    <Droplets size={14} className="text-cyan-400" />
                    <div>
                      <span className="text-slate-400">湿度</span>
                      <p className="font-mono font-bold text-cyan-400">
                        {selectedCage.humidity.toFixed(1)}%
                      </p>
                    </div>
                  </div>
                </div>
                <div className="text-xs text-slate-400 mb-3">
                  <p>最后投料: {selectedCage.lastFeedTime
                    ? selectedCage.lastFeedTime.toLocaleTimeString()
                    : '未投料'}</p>
                  <p>今日投料次数: <span className="text-green-400 font-bold">{selectedCage.feedCount}</span></p>
                </div>
                <button
                  onClick={handleFeedSingle}
                  disabled={robot.isMoving || robot.isFeeding}
                  className="w-full py-2 bg-gradient-to-r from-green-600 to-emerald-500 text-white rounded-lg text-sm font-semibold hover:from-green-500 hover:to-emerald-400 transition-all disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2 shadow-lg shadow-green-500/20"
                >
                  <Play size={14} />
                  投料
                </button>
              </div>
            )}

            <div className="bg-slate-800/50 rounded-lg p-3 border border-slate-700">
              <h3 className="text-sm font-semibold text-slate-200 mb-3">笼位列表</h3>
              <div className="space-y-2">
                {[0, 1, 2].map((layer) => (
                  <div key={layer} className="border border-slate-600 rounded overflow-hidden">
                    <button
                      onClick={() => toggleLayer(layer)}
                      className="w-full px-3 py-2 bg-slate-700/50 flex items-center justify-between text-xs text-slate-300 hover:bg-slate-700 transition-colors"
                    >
                      <span className="font-semibold">第 {layer + 1} 层</span>
                      <div className="flex items-center gap-2">
                        <span className="text-slate-400">8个笼位</span>
                        {expandedLayers.includes(layer) ? (
                          <ChevronUp size={14} />
                        ) : (
                          <ChevronDown size={14} />
                        )}
                      </div>
                    </button>
                    {expandedLayers.includes(layer) && (
                      <div className="p-2 grid grid-cols-4 gap-1">
                        {cages
                          .filter((c) => c.layer === layer)
                          .map((cage) => (
                            <button
                              key={cage.id}
                              onClick={() => selectCage(cage.id)}
                              className={`p-1 text-[10px] rounded font-mono transition-all ${
                                selectedCageId === cage.id
                                  ? 'bg-blue-500 text-white'
                                  : cage.isAlert
                                  ? 'bg-red-500/30 text-red-300 border border-red-500/50 animate-pulse'
                                  : 'bg-slate-700/50 text-slate-300 hover:bg-slate-600'
                              }`}
                            >
                              {String(cage.position + 1).padStart(2, '0')}
                            </button>
                          ))}
                      </div>
                    )}
                    {expandedLayers.includes(layer) && (
                      <div className="p-2 pt-0">
                        <button
                          onClick={() => handleFeedRow(layer)}
                          disabled={robot.isMoving || robot.isFeeding}
                          className="w-full py-1.5 bg-emerald-600/80 text-white rounded text-xs hover:bg-emerald-500 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                        >
                          整排投料
                        </button>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </div>

            <div className="bg-slate-800/50 rounded-lg p-3 border border-slate-700">
              <h3 className="text-sm font-semibold text-slate-200 mb-3 flex items-center gap-2">
                <Settings size={14} className="text-purple-400" />
                阈值配置
              </h3>
              <div className="space-y-3">
                <div>
                  <label className="text-xs text-slate-400 block mb-1">温度范围 (°C)</label>
                  <div className="flex gap-2">
                    <input
                      type="number"
                      value={tempMin}
                      onChange={(e) => setTempMin(Number(e.target.value))}
                      className="flex-1 bg-slate-900 border border-slate-600 rounded px-2 py-1 text-xs text-slate-200 focus:border-blue-500 focus:outline-none"
                    />
                    <span className="text-slate-500 self-center">~</span>
                    <input
                      type="number"
                      value={tempMax}
                      onChange={(e) => setTempMax(Number(e.target.value))}
                      className="flex-1 bg-slate-900 border border-slate-600 rounded px-2 py-1 text-xs text-slate-200 focus:border-blue-500 focus:outline-none"
                    />
                  </div>
                </div>
                <div>
                  <label className="text-xs text-slate-400 block mb-1">湿度范围 (%)</label>
                  <div className="flex gap-2">
                    <input
                      type="number"
                      value={humMin}
                      onChange={(e) => setHumMin(Number(e.target.value))}
                      className="flex-1 bg-slate-900 border border-slate-600 rounded px-2 py-1 text-xs text-slate-200 focus:border-blue-500 focus:outline-none"
                    />
                    <span className="text-slate-500 self-center">~</span>
                    <input
                      type="number"
                      value={humMax}
                      onChange={(e) => setHumMax(Number(e.target.value))}
                      className="flex-1 bg-slate-900 border border-slate-600 rounded px-2 py-1 text-xs text-slate-200 focus:border-blue-500 focus:outline-none"
                    />
                  </div>
                </div>
                <button
                  onClick={handleSaveThresholds}
                  className="w-full py-1.5 bg-purple-600 text-white rounded text-xs hover:bg-purple-500 transition-colors"
                >
                  保存阈值
                </button>
              </div>
            </div>
          </div>
        )}

        {activeTab === 'alert' && (
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-semibold text-red-400 flex items-center gap-2">
                <AlertTriangle size={16} />
                异常告警
              </h3>
              <span className="text-xs bg-red-500/20 text-red-400 px-2 py-0.5 rounded-full">
                {alertCages.length} 个异常
              </span>
            </div>

            {alertCages.length === 0 ? (
              <div className="text-center py-8 text-slate-500">
                <div className="text-4xl mb-2">✓</div>
                <p className="text-sm">所有笼位正常运行</p>
              </div>
            ) : (
              <div className="space-y-2">
                {alertCages.map((cage) => (
                  <div
                    key={cage.id}
                    onClick={() => selectCage(cage.id)}
                    className={`p-3 rounded-lg border cursor-pointer transition-all ${
                      selectedCageId === cage.id
                        ? 'bg-red-500/20 border-red-500'
                        : 'bg-red-500/10 border-red-500/30 hover:bg-red-500/15'
                    }`}
                  >
                    <div className="flex items-center justify-between mb-2">
                      <span className="font-mono font-bold text-red-300">{cage.id}</span>
                      <span className="text-xs text-red-400 bg-red-500/20 px-2 py-0.5 rounded">
                        {cage.alertType === 'temperature'
                          ? '温度异常'
                          : cage.alertType === 'humidity'
                          ? '湿度异常'
                          : '温湿度异常'}
                      </span>
                    </div>
                    <div className="grid grid-cols-2 gap-2 text-xs">
                      <div className="flex items-center gap-1">
                        <Thermometer size={12} className="text-orange-400" />
                        <span className={cage.alertType !== 'humidity' ? 'text-red-400 font-bold' : 'text-slate-300'}>
                          {cage.temperature.toFixed(1)}°C
                        </span>
                      </div>
                      <div className="flex items-center gap-1">
                        <Droplets size={12} className="text-cyan-400" />
                        <span className={cage.alertType !== 'temperature' ? 'text-red-400 font-bold' : 'text-slate-300'}>
                          {cage.humidity.toFixed(1)}%
                        </span>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {activeTab === 'report' && (
          <div className="space-y-4">
            <div className="bg-slate-800/50 rounded-lg p-3 border border-slate-700">
              <h3 className="text-sm font-semibold text-slate-200 mb-3 flex items-center gap-2">
                <BarChart3 size={14} className="text-blue-400" />
                今日统计
              </h3>
              <div className="grid grid-cols-2 gap-2 text-xs">
                <div className="bg-slate-900/50 rounded p-2">
                  <span className="text-slate-400">最高温度</span>
                  <p className="font-mono font-bold text-red-400 text-sm">
                    {Math.max(...cages.map((c) => c.temperature)).toFixed(1)}°C
                  </p>
                </div>
                <div className="bg-slate-900/50 rounded p-2">
                  <span className="text-slate-400">最低温度</span>
                  <p className="font-mono font-bold text-blue-400 text-sm">
                    {Math.min(...cages.map((c) => c.temperature)).toFixed(1)}°C
                  </p>
                </div>
                <div className="bg-slate-900/50 rounded p-2">
                  <span className="text-slate-400">平均湿度</span>
                  <p className="font-mono font-bold text-cyan-400 text-sm">
                    {(cages.reduce((sum, c) => sum + c.humidity, 0) / cages.length).toFixed(1)}%
                  </p>
                </div>
                <div className="bg-slate-900/50 rounded p-2">
                  <span className="text-slate-400">总投料次数</span>
                  <p className="font-mono font-bold text-green-400 text-sm">
                    {cages.reduce((sum, c) => sum + c.feedCount, 0)}
                  </p>
                </div>
              </div>
            </div>

            <div className="bg-slate-800/50 rounded-lg p-3 border border-slate-700">
              <h3 className="text-sm font-semibold text-slate-200 mb-3">各笼位投料次数</h3>
              <div className="space-y-1 max-h-40 overflow-y-auto">
                {cages.map((cage) => (
                  <div key={cage.id} className="flex items-center gap-2 text-xs">
                    <span className="font-mono text-slate-400 w-16">{cage.id}</span>
                    <div className="flex-1 bg-slate-700 rounded-full h-3 overflow-hidden">
                      <div
                        className="h-full bg-gradient-to-r from-green-500 to-emerald-400 transition-all"
                        style={{
                          width: `${Math.min(100, (cage.feedCount / 10) * 100)}%`,
                        }}
                      />
                    </div>
                    <span className="text-slate-300 w-6 text-right">{cage.feedCount}</span>
                  </div>
                ))}
              </div>
            </div>

            <button
              onClick={() => {
                const csvContent = [
                  ['笼位编号', '时间', '温度(°C)', '湿度(%)'].join(','),
                  ...cages.slice(0, 5).flatMap((cage) =>
                    Array.from({ length: 10 }, (_, i) => [
                      cage.id,
                      new Date(Date.now() - (10 - i) * 3600000).toISOString(),
                      (cage.temperature + (Math.random() - 0.5) * 2).toFixed(2),
                      (cage.humidity + (Math.random() - 0.5) * 5).toFixed(2),
                    ].join(','))
                  )
                ].join('\n');

                const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
                const link = document.createElement('a');
                link.href = URL.createObjectURL(blob);
                link.download = `sensor_data_${new Date().toISOString().slice(0, 10)}.csv`;
                link.click();
              }}
              className="w-full py-2.5 bg-gradient-to-r from-indigo-600 to-purple-500 text-white rounded-lg text-sm font-semibold hover:from-indigo-500 hover:to-purple-400 transition-all flex items-center justify-center gap-2 shadow-lg shadow-purple-500/20"
            >
              <Download size={16} />
              导出CSV数据
            </button>
          </div>
        )}

        {activeTab === 'schedule' && (
          <SchedulePanel />
        )}
      </div>

      <div className="p-3 border-t border-slate-700 bg-slate-900/80">
        <div className="flex items-center justify-between text-xs text-slate-400">
          <span>系统状态: <span className="text-green-400">● 在线</span></span>
          <span>{new Date().toLocaleTimeString()}</span>
        </div>
      </div>
    </div>
  );
}

function SchedulePanel() {
  const { config, toggleSchedule, addSchedule, removeSchedule, feedRow } = useFarmStore();
  const [newTime, setNewTime] = useState('08:00');

  const handleAddSchedule = () => {
    if (newTime && !config.schedule.find((s) => s.time === newTime)) {
      addSchedule(newTime);
    }
  };

  const executeScheduledFeed = () => {
    for (let layer = 0; layer < 3; layer++) {
      setTimeout(() => feedRow(layer), layer * 2000);
    }
  };

  return (
    <div className="space-y-4">
      <div className="bg-slate-800/50 rounded-lg p-3 border border-slate-700">
        <h3 className="text-sm font-semibold text-slate-200 mb-3 flex items-center gap-2">
          <Clock size={14} className="text-yellow-400" />
          定时投料计划
        </h3>
        <div className="space-y-2">
          {config.schedule.map((item, index) => (
            <div
              key={index}
              className={`flex items-center justify-between p-2 rounded border ${
                item.enabled
                  ? 'bg-green-500/10 border-green-500/30'
                  : 'bg-slate-700/30 border-slate-600'
              }`}
            >
              <div className="flex items-center gap-3">
                <span className={`font-mono text-lg ${item.enabled ? 'text-green-400' : 'text-slate-500'}`}>
                  {item.time}
                </span>
                <span className="text-xs text-slate-400">全层投料</span>
              </div>
              <div className="flex items-center gap-2">
                <button
                  onClick={() => toggleSchedule(index)}
                  className={`w-10 h-5 rounded-full transition-colors relative ${
                    item.enabled ? 'bg-green-500' : 'bg-slate-600'
                  }`}
                >
                  <div
                    className={`absolute top-0.5 w-4 h-4 bg-white rounded-full transition-transform ${
                      item.enabled ? 'translate-x-5' : 'translate-x-0.5'
                    }`}
                  />
                </button>
                <button
                  onClick={() => removeSchedule(index)}
                  className="text-red-400 hover:text-red-300 text-xs"
                >
                  删除
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>

      <div className="bg-slate-800/50 rounded-lg p-3 border border-slate-700">
        <h3 className="text-sm font-semibold text-slate-200 mb-3">添加定时任务</h3>
        <div className="flex gap-2">
          <input
            type="time"
            value={newTime}
            onChange={(e) => setNewTime(e.target.value)}
            className="flex-1 bg-slate-900 border border-slate-600 rounded px-3 py-2 text-sm text-slate-200 focus:border-blue-500 focus:outline-none"
          />
          <button
            onClick={handleAddSchedule}
            className="px-4 py-2 bg-blue-600 text-white rounded text-sm hover:bg-blue-500 transition-colors"
          >
            添加
          </button>
        </div>
      </div>

      <div className="bg-amber-500/10 border border-amber-500/30 rounded-lg p-3">
        <p className="text-xs text-amber-300">
          💡 提示：系统将在设定时间自动执行全层投料任务。默认包含早8点和晚5点两个投料时段。
        </p>
      </div>

      <button
        onClick={executeScheduledFeed}
        className="w-full py-2 bg-gradient-to-r from-amber-600 to-orange-500 text-white rounded-lg text-sm font-semibold hover:from-amber-500 hover:to-orange-400 transition-all"
      >
        立即测试投料
      </button>
    </div>
  );
}
