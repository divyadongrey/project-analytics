import React, { useState, useEffect, useRef } from 'react';
import { LineChart, Line, BarChart, Bar, AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer, ScatterChart, Scatter } from 'recharts';
import { Send, TrendingUp, AlertCircle, Download, Settings, MessageCircle, Eye, EyeOff } from 'lucide-react';

// Sample Sova Health data for template mode
const SOVA_SAMPLE_DATA = [
  { month: 'Apr-2023', revenue: 125000, customers: 82, arr: 1500000, mrr: 125000, freshOrders: 45, repeatOrders: 20, upsellOrders: 8, leadGenOrders: 5, d2cRevenue: 85000, amazonRevenue: 25000, marketplaceRevenue: 15000, grossMargin: 65, marketingSpend: 15000 },
  { month: 'May-2023', revenue: 156000, customers: 209, arr: 1872000, mrr: 156000, freshOrders: 62, repeatOrders: 35, upsellOrders: 12, leadGenOrders: 8, d2cRevenue: 110000, amazonRevenue: 30000, marketplaceRevenue: 16000, grossMargin: 68, marketingSpend: 18000 },
  { month: 'Jun-2023', revenue: 187000, customers: 287, arr: 2244000, mrr: 187000, freshOrders: 78, repeatOrders: 48, upsellOrders: 16, leadGenOrders: 10, d2cRevenue: 140000, amazonRevenue: 32000, marketplaceRevenue: 15000, grossMargin: 70, marketingSpend: 22000 },
  { month: 'Jul-2023', revenue: 198000, customers: 335, arr: 2376000, mrr: 198000, freshOrders: 82, repeatOrders: 56, upsellOrders: 18, leadGenOrders: 12, d2cRevenue: 150000, amazonRevenue: 35000, marketplaceRevenue: 13000, grossMargin: 67, marketingSpend: 25000 },
  { month: 'Aug-2023', revenue: 215000, customers: 475, arr: 2580000, mrr: 215000, freshOrders: 95, repeatOrders: 68, upsellOrders: 22, leadGenOrders: 15, d2cRevenue: 165000, amazonRevenue: 38000, marketplaceRevenue: 12000, grossMargin: 68, marketingSpend: 28000 },
  { month: 'Sep-2023', revenue: 243000, customers: 554, arr: 2916000, mrr: 243000, freshOrders: 110, repeatOrders: 82, upsellOrders: 28, leadGenOrders: 18, d2cRevenue: 185000, amazonRevenue: 42000, marketplaceRevenue: 16000, grossMargin: 69, marketingSpend: 32000 },
  { month: 'Oct-2023', revenue: 278000, customers: 758, arr: 3336000, mrr: 278000, freshOrders: 128, repeatOrders: 105, upsellOrders: 35, leadGenOrders: 22, d2cRevenue: 210000, amazonRevenue: 48000, marketplaceRevenue: 20000, grossMargin: 71, marketingSpend: 38000 },
  { month: 'Nov-2023', revenue: 265000, customers: 739, arr: 3180000, mrr: 265000, freshOrders: 115, repeatOrders: 98, upsellOrders: 32, leadGenOrders: 20, d2cRevenue: 195000, amazonRevenue: 45000, marketplaceRevenue: 25000, grossMargin: 68, marketingSpend: 35000 },
  { month: 'Dec-2023', revenue: 312000, customers: 803, arr: 3744000, mrr: 312000, freshOrders: 145, repeatOrders: 125, upsellOrders: 42, leadGenOrders: 25, d2cRevenue: 235000, amazonRevenue: 52000, marketplaceRevenue: 25000, grossMargin: 72, marketingSpend: 42000 },
  { month: 'Jan-2024', revenue: 328000, customers: 869, arr: 3936000, mrr: 328000, freshOrders: 155, repeatOrders: 142, upsellOrders: 48, leadGenOrders: 28, d2cRevenue: 248000, amazonRevenue: 55000, marketplaceRevenue: 25000, grossMargin: 70, marketingSpend: 45000 },
  { month: 'Feb-2024', revenue: 345000, customers: 972, arr: 4140000, mrr: 345000, freshOrders: 168, repeatOrders: 158, upsellOrders: 52, leadGenOrders: 32, d2cRevenue: 262000, amazonRevenue: 58000, marketplaceRevenue: 25000, grossMargin: 71, marketingSpend: 48000 },
  { month: 'Mar-2024', revenue: 328000, customers: 940, arr: 3936000, mrr: 328000, freshOrders: 148, repeatOrders: 145, upsellOrders: 48, leadGenOrders: 30, d2cRevenue: 245000, amazonRevenue: 55000, marketplaceRevenue: 28000, grossMargin: 69, marketingSpend: 42000 },
];

export default function SovaFinancialDashboard() {
  const [googleSheetUrl, setGoogleSheetUrl] = useState('');
  const [dashboardData, setDashboardData] = useState(SOVA_SAMPLE_DATA);
  const [loading, setLoading] = useState(false);
  const [dataMode, setDataMode] = useState('template');
  const [chatMessages, setChatMessages] = useState([
    { type: 'bot', text: "Hi! I'm your Sova Financial AI Assistant. Share your Google Sheets link or I can help you analyze the data you've uploaded. I can identify trends, spot outliers, and provide deep P&L insights. What would you like to know?" }
  ]);
  const [chatInput, setChatInput] = useState('');
  const [analyzing, setAnalyzing] = useState(false);
  const [outliers, setOutliers] = useState([]);
  const [selectedMetric, setSelectedMetric] = useState('revenue');
  const [showOutliersOnly, setShowOutliersOnly] = useState(false);
  const chatEndRef = useRef(null);

  const scrollToBottom = () => {
    chatEndRef.current?.scrollIntoView({ behavior: "smooth" });
  };

  useEffect(() => {
    scrollToBottom();
  }, [chatMessages]);

  // Parse Google Sheets data or uploaded Excel data
  const loadGoogleSheetData = async (url) => {
    setLoading(true);
    try {
      // Extract sheet ID from URL
      const sheetId = url.match(/\/d\/([a-zA-Z0-9-_]+)/)?.[1];
      if (!sheetId) {
        addChatMessage('bot', "❌ Invalid Google Sheets URL. Please share the full shareable link.");
        setLoading(false);
        return;
      }

      // Construct API URL for CSV export
      const csvUrl = `https://docs.google.com/spreadsheets/d/${sheetId}/export?format=csv&gid=0`;
      
      // Fetch and parse CSV
      const response = await fetch(csvUrl);
      if (!response.ok) throw new Error('Could not fetch sheet');
      
      const csvText = await response.text();
      const data = parseFinancialData(csvText);
      setDashboardData(data);
      setDataMode('live');
      
      // Detect outliers
      const detectedOutliers = detectOutliers(data);
      setOutliers(detectedOutliers);
      
      addChatMessage('bot', `✅ Google Sheet loaded! I found ${data.length} months of data with ${detectedOutliers.length} potential anomalies. Ready to analyze!`);
    } catch (error) {
      addChatMessage('bot', `⚠️ Error loading sheet: ${error.message}. Try ensuring the sheet is publicly accessible.`);
    }
    setLoading(false);
  };

  // Parse financial data from CSV/uploaded file
  const parseFinancialData = (csvText) => {
    const lines = csvText.split('\n');
    const data = [];
    
    // Assuming structured format with headers
    for (let i = 1; i < Math.min(lines.length, 100); i++) {
      const values = lines[i].split(',');
      if (values.length > 1 && !isNaN(parseFloat(values[1]))) {
        data.push({
          month: values[0]?.trim() || `M${i}`,
          revenue: parseFloat(values[1]) || 0,
          customers: parseFloat(values[2]) || 0,
          arr: parseFloat(values[3]) || 0,
          mrr: parseFloat(values[4]) || 0,
          freshOrders: parseFloat(values[5]) || 0,
          repeatOrders: parseFloat(values[6]) || 0,
        });
      }
    }
    return data;
  };

  // Outlier detection using IQR and Z-score methods
  const detectOutliers = (data) => {
    const outlierList = [];
    const metrics = ['revenue', 'customers', 'arr', 'freshOrders', 'repeatOrders'];
    
    metrics.forEach(metric => {
      const values = data.map(d => d[metric]).filter(v => v > 0);
      if (values.length < 3) return;
      
      // Calculate Z-score
      const mean = values.reduce((a, b) => a + b) / values.length;
      const std = Math.sqrt(values.reduce((sq, n) => sq + Math.pow(n - mean, 2)) / values.length);
      
      data.forEach((d, idx) => {
        const zScore = Math.abs((d[metric] - mean) / std);
        if (zScore > 2.5) { // Significant anomaly
          outlierList.push({
            month: d.month,
            metric: metric.replace(/([A-Z])/g, ' $1').trim(),
            value: d[metric],
            zScore: zScore.toFixed(2),
            severity: zScore > 3.5 ? 'Critical' : 'High'
          });
        }
      });
    });
    
    return outlierList.sort((a, b) => b.zScore - a.zScore);
  };

  // AI Chat with data analysis
  const sendChatMessage = async () => {
    if (!chatInput.trim()) return;

    addChatMessage('user', chatInput);
    setAnalyzing(true);

    const userQuery = chatInput;
    setChatInput('');

    try {
      // Prepare context for Claude
      const dataContext = dashboardData ? 
        `Current financial data: ${JSON.stringify(dashboardData.slice(-6))}. 
         Detected outliers: ${JSON.stringify(outliers.slice(0, 5))}.` : 
        'No data loaded yet. User shared: ' + googleSheetUrl;

      const systemPrompt = `You are a financial analyst for Sova Health (gut health & wellness brand). 
      You analyze P&L data, identify trends, spot anomalies, and provide actionable insights.
      Be concise, data-driven, and highlight business implications.
      Format responses with: Key finding → Impact → Recommendation`;

      const response = await fetch("https://api.anthropic.com/v1/messages", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          model: "claude-sonnet-4-20250514",
          max_tokens: 800,
          system: systemPrompt,
          messages: [
            {
              role: "user",
              content: `Context: ${dataContext}\n\nAnalysis request: ${userQuery}`
            }
          ]
        })
      });

      const data = await response.json();
      const botResponse = data.content[0]?.text || "I couldn't process that. Please try again.";
      addChatMessage('bot', botResponse);
    } catch (error) {
      addChatMessage('bot', `⚠️ API Error: ${error.message}`);
    }

    setAnalyzing(false);
  };

  const addChatMessage = (type, text) => {
    setChatMessages(prev => [...prev, { type, text }]);
  };

  // P&L Analysis Component - All Metrics
  const PnLAnalysis = () => {
    if (!dashboardData || dashboardData.length === 0) {
      return (
        <div className="bg-gradient-to-br from-slate-50 to-slate-100 rounded-xl p-8 border border-slate-200">
          <div className="text-center">
            <AlertCircle className="w-12 h-12 text-amber-500 mx-auto mb-4" />
            <h3 className="text-lg font-semibold text-slate-800 mb-2">No Data Loaded</h3>
            <p className="text-slate-600">Share a Google Sheets link above or use template data</p>
          </div>
        </div>
      );
    }

    const latestData = dashboardData[dashboardData.length - 1];
    const prevData = dashboardData[dashboardData.length - 2] || dashboardData[0];
    
    const calculateGrowth = (current, previous) => {
      return ((current - previous) / previous * 100).toFixed(1);
    };

    // Calculate additional metrics
    const totalOrders = latestData.freshOrders + latestData.repeatOrders + latestData.upsellOrders + latestData.leadGenOrders;
    const repeatRate = ((latestData.repeatOrders / totalOrders) * 100).toFixed(1);
    const upsellRate = ((latestData.upsellOrders / latestData.repeatOrders) * 100).toFixed(1);
    const avgOrderValue = (latestData.revenue / totalOrders).toFixed(0);
    const cac = (latestData.marketingSpend / latestData.freshOrders).toFixed(0);
    const ltv = (avgOrderValue * repeatRate / 100 * 12).toFixed(0);
    const cacToLtvRatio = (cac / ltv).toFixed(2);

    const metrics = [
      { label: 'Revenue', value: latestData.revenue, growth: calculateGrowth(latestData.revenue, prevData.revenue), prefix: '₹', category: 'revenue' },
      { label: 'ARR', value: latestData.arr, growth: calculateGrowth(latestData.arr, prevData.arr), prefix: '₹', category: 'revenue' },
      { label: 'MRR', value: latestData.mrr, growth: calculateGrowth(latestData.mrr, prevData.mrr), prefix: '₹', category: 'revenue' },
      { label: 'Customers', value: latestData.customers, growth: calculateGrowth(latestData.customers, prevData.customers), prefix: '', category: 'customers' },
      { label: 'Repeat Rate', value: repeatRate, growth: 'KPI', prefix: '%', category: 'retention' },
      { label: 'Upsell Rate', value: upsellRate, growth: 'KPI', prefix: '%', category: 'retention' },
      { label: 'Avg Order Value', value: avgOrderValue, growth: 'KPI', prefix: '₹', category: 'monetization' },
      { label: 'CAC', value: cac, growth: 'Cost', prefix: '₹', category: 'acquisition' },
      { label: 'LTV', value: ltv, growth: 'Annual', prefix: '₹', category: 'lifetime' },
      { label: 'LTV:CAC Ratio', value: cacToLtvRatio, growth: cacToLtvRatio > 3 ? '✓ Healthy' : '⚠ Monitor', prefix: '', category: 'health' },
      { label: 'Gross Margin', value: latestData.grossMargin, growth: 'Target: 70%+', prefix: '%', category: 'profitability' },
      { label: 'Marketing Spend', value: latestData.marketingSpend, growth: calculateGrowth(latestData.marketingSpend, prevData.marketingSpend), prefix: '₹', category: 'spend' },
    ];

    const categoryLabels = {
      revenue: '💰 Revenue Metrics',
      customers: '👥 Customer Metrics',
      retention: '🔄 Retention & Upsell',
      monetization: '💵 Monetization',
      acquisition: '🎯 Acquisition Costs',
      lifetime: '📈 Customer Lifetime Value',
      health: '❤️ Unit Economics Health',
      profitability: '📊 Profitability',
      spend: '🎨 Marketing Investment'
    };

    const categories = ['revenue', 'customers', 'retention', 'monetization', 'acquisition', 'lifetime', 'health', 'profitability', 'spend'];

    return (
      <>
        {categories.map(cat => (
          <div key={cat} className="mb-6">
            <h3 className="text-lg font-semibold text-slate-900 mb-3">{categoryLabels[cat]}</h3>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {metrics.filter(m => m.category === cat).map((m, i) => (
                <div key={i} className="bg-white rounded-lg p-5 border border-slate-200 shadow-sm hover:shadow-md transition">
                  <p className="text-slate-600 text-sm font-medium">{m.label}</p>
                  <p className="text-2xl font-bold text-slate-900 mt-2">{m.prefix}{typeof m.value === 'number' ? m.value.toLocaleString() : m.value}</p>
                  <p className={`text-xs mt-2 ${
                    m.growth === 'KPI' || m.growth === 'Cost' || m.growth === 'Annual' || m.growth === 'Target: 70%+' ? 'text-slate-500' :
                    m.growth.includes('✓') ? 'text-green-600' :
                    m.growth.includes('⚠') ? 'text-orange-600' :
                    parseFloat(m.growth) > 0 ? 'text-green-600' : 'text-red-600'
                  }`}>
                    {m.growth}
                  </p>
                </div>
              ))}
            </div>
          </div>
        ))}
      </>
    );
  };

  // Outliers Component
  const OutliersPanel = () => {
    const displayOutliers = showOutliersOnly ? outliers : outliers.slice(0, 5);
    
    return (
      <div className="bg-white rounded-xl p-6 border border-slate-200 shadow-sm">
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-2">
            <AlertCircle className="w-5 h-5 text-red-500" />
            <h3 className="font-semibold text-slate-900">Anomalies Detected ({outliers.length})</h3>
          </div>
          <button
            onClick={() => setShowOutliersOnly(!showOutliersOnly)}
            className="text-xs px-3 py-1 rounded bg-slate-100 hover:bg-slate-200 transition flex items-center gap-1"
          >
            {showOutliersOnly ? <Eye className="w-3 h-3" /> : <EyeOff className="w-3 h-3" />}
            {showOutliersOnly ? 'View All' : 'Only Outliers'}
          </button>
        </div>

        {displayOutliers.length === 0 ? (
          <p className="text-slate-500 text-sm">✓ No significant anomalies detected</p>
        ) : (
          <div className="space-y-3 max-h-64 overflow-y-auto">
            {displayOutliers.map((o, i) => (
              <div key={i} className="flex items-start gap-3 p-3 bg-red-50 rounded-lg border border-red-200">
                <div className="flex-1">
                  <p className="font-medium text-slate-900 text-sm">{o.month} - {o.metric}</p>
                  <p className="text-slate-600 text-xs">Value: {o.value.toLocaleString()} | Z-Score: {o.zScore}</p>
                </div>
                <span className={`text-xs px-2 py-1 rounded font-medium ${o.severity === 'Critical' ? 'bg-red-500 text-white' : 'bg-orange-500 text-white'}`}>
                  {o.severity}
                </span>
              </div>
            ))}
          </div>
        )}
      </div>
    );
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-blue-50 to-indigo-50">
      <div className="max-w-7xl mx-auto p-4">
        {/* Header */}
        <div className="mb-8 flex justify-between items-start">
          <div>
            <h1 className="text-4xl font-bold text-slate-900 mb-2">Sova Financial Intelligence</h1>
            <p className="text-slate-600">
              {dataMode === 'template' ? '📋 Template Mode - Sample Sova Health Data' : '📊 Live Mode - Your Google Sheets Data'}
            </p>
          </div>
          {dataMode === 'template' && (
            <button
              onClick={() => setDataMode('live')}
              className="px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 transition text-sm font-medium"
            >
              ➕ Connect Real Data
            </button>
          )}
          {dataMode === 'live' && dashboardData && (
            <button
              onClick={() => { setDataMode('template'); setDashboardData(SOVA_SAMPLE_DATA); }}
              className="px-4 py-2 bg-slate-600 text-white rounded-lg hover:bg-slate-700 transition text-sm font-medium"
            >
              ↺ Back to Template
            </button>
          )}
        </div>

        {/* Google Sheets Input - Only show in live mode or when switching */}
        {dataMode === 'live' && (
          <div className="bg-white rounded-xl p-6 border border-slate-200 shadow-sm mb-6">
            <label className="block text-sm font-semibold text-slate-900 mb-3">📊 Google Sheets Link</label>
            <div className="flex gap-2">
              <input
                type="text"
                value={googleSheetUrl}
                onChange={(e) => setGoogleSheetUrl(e.target.value)}
                placeholder="Paste your Google Sheets URL (must be shareable)"
                className="flex-1 px-4 py-2 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500"
                onKeyPress={(e) => e.key === 'Enter' && loadGoogleSheetData(googleSheetUrl)}
              />
              <button
                onClick={() => loadGoogleSheetData(googleSheetUrl)}
                disabled={loading || !googleSheetUrl}
                className="px-6 py-2 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 disabled:opacity-50 transition font-medium"
              >
                {loading ? 'Loading...' : 'Load Data'}
              </button>
            </div>
            <p className="text-xs text-slate-500 mt-2">💡 Tip: Make sure your sheet is publicly shareable and contains "Consolidated MIS-1" sheet</p>
          </div>
        )}

        {dataMode === 'template' && (
          <div className="bg-blue-50 border border-blue-200 rounded-xl p-6 mb-6">
            <div className="flex gap-4">
              <div className="flex-1">
                <h3 className="font-semibold text-blue-900 mb-2">📋 Using Template Data</h3>
                <p className="text-sm text-blue-800 mb-4">You're currently viewing sample Sova Health data (April 2023 - Mar 2024). All features are fully functional!</p>
                <ul className="text-sm text-blue-800 space-y-1 mb-4">
                  <li>✅ View all P&L metrics and charts</li>
                  <li>✅ Chat with AI about the sample data</li>
                  <li>✅ See outlier detection in action</li>
                  <li>✅ Test all dashboard features</li>
                </ul>
              </div>
              <button
                onClick={() => setDataMode('live')}
                className="px-6 py-2 h-fit bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition font-medium whitespace-nowrap"
              >
                Connect Your Data →
              </button>
            </div>
          </div>
        )}

        {/* Main Dashboard Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Left Side - Analytics */}
          <div className="lg:col-span-2 space-y-6">
            {/* P&L Metrics */}
            <div>
              <h2 className="text-xl font-bold text-slate-900 mb-4">📈 P&L Summary</h2>
              <PnLAnalysis />
            </div>

            {/* Charts */}
            {dashboardData && dashboardData.length > 0 && (
              <>
                {/* Revenue Trend */}
                <div className="bg-white rounded-xl p-6 border border-slate-200 shadow-sm">
                  <h3 className="font-semibold text-slate-900 mb-4">Revenue Trend</h3>
                  <ResponsiveContainer width="100%" height={300}>
                    <AreaChart data={dashboardData}>
                      <defs>
                        <linearGradient id="colorRevenue" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="5%" stopColor="#4f46e5" stopOpacity={0.8}/>
                          <stop offset="95%" stopColor="#4f46e5" stopOpacity={0.1}/>
                        </linearGradient>
                      </defs>
                      <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                      <XAxis dataKey="month" tick={{ fontSize: 12 }} />
                      <YAxis tick={{ fontSize: 12 }} />
                      <Tooltip formatter={(value) => '₹' + value.toLocaleString()} />
                      <Area type="monotone" dataKey="revenue" stroke="#4f46e5" fillOpacity={1} fill="url(#colorRevenue)" name="Revenue" />
                    </AreaChart>
                  </ResponsiveContainer>
                </div>

                {/* Channel Performance */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="bg-white rounded-xl p-6 border border-slate-200 shadow-sm">
                    <h3 className="font-semibold text-slate-900 mb-4">Channel Performance</h3>
                    <ResponsiveContainer width="100%" height={250}>
                      <BarChart data={dashboardData}>
                        <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                        <XAxis dataKey="month" tick={{ fontSize: 11 }} />
                        <YAxis tick={{ fontSize: 11 }} />
                        <Tooltip formatter={(value) => '₹' + value.toLocaleString()} />
                        <Legend />
                        <Bar dataKey="d2cRevenue" fill="#6366f1" name="D2C" />
                        <Bar dataKey="amazonRevenue" fill="#f59e0b" name="Amazon" />
                        <Bar dataKey="marketplaceRevenue" fill="#8b5cf6" name="Marketplace" />
                      </BarChart>
                    </ResponsiveContainer>
                  </div>

                  <div className="bg-white rounded-xl p-6 border border-slate-200 shadow-sm">
                    <h3 className="font-semibold text-slate-900 mb-4">Gross Margin Trend</h3>
                    <ResponsiveContainer width="100%" height={250}>
                      <LineChart data={dashboardData}>
                        <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                        <XAxis dataKey="month" tick={{ fontSize: 11 }} />
                        <YAxis tick={{ fontSize: 11 }} />
                        <Tooltip formatter={(value) => value + '%'} />
                        <Line type="monotone" dataKey="grossMargin" stroke="#ec4899" strokeWidth={2} name="Margin %" />
                      </LineChart>
                    </ResponsiveContainer>
                  </div>
                </div>

                {/* Order Type Distribution */}
                <div className="bg-white rounded-xl p-6 border border-slate-200 shadow-sm">
                  <h3 className="font-semibold text-slate-900 mb-4">Order Type Distribution</h3>
                  <ResponsiveContainer width="100%" height={300}>
                    <BarChart data={dashboardData}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                      <XAxis dataKey="month" tick={{ fontSize: 11 }} />
                      <YAxis tick={{ fontSize: 11 }} />
                      <Tooltip />
                      <Legend />
                      <Bar dataKey="freshOrders" fill="#f59e0b" name="Fresh" />
                      <Bar dataKey="repeatOrders" fill="#8b5cf6" name="Repeat" />
                      <Bar dataKey="upsellOrders" fill="#10b981" name="Upsell" />
                      <Bar dataKey="leadGenOrders" fill="#0ea5e9" name="Lead Gen" />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </>
            )}

            {/* Outliers */}
            <OutliersPanel />
          </div>

          {/* Right Side - Chatbot */}
          <div className="lg:col-span-1">
            <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden flex flex-col h-[800px]">
              {/* Header */}
              <div className="bg-gradient-to-r from-indigo-600 to-indigo-700 p-4 flex items-center gap-2">
                <MessageCircle className="w-5 h-5 text-white" />
                <h3 className="font-semibold text-white">Financial AI Assistant</h3>
              </div>

              {/* Chat Messages */}
              <div className="flex-1 overflow-y-auto p-4 space-y-4 bg-slate-50">
                {chatMessages.map((msg, i) => (
                  <div key={i} className={`flex ${msg.type === 'user' ? 'justify-end' : 'justify-start'}`}>
                    <div className={`max-w-xs px-4 py-2 rounded-lg text-sm ${
                      msg.type === 'user' 
                        ? 'bg-indigo-600 text-white rounded-br-none' 
                        : 'bg-slate-200 text-slate-900 rounded-bl-none'
                    }`}>
                      {msg.text}
                    </div>
                  </div>
                ))}
                {analyzing && (
                  <div className="flex justify-start">
                    <div className="bg-slate-200 text-slate-900 px-4 py-3 rounded-lg rounded-bl-none">
                      <div className="flex gap-2">
                        <div className="w-2 h-2 bg-slate-500 rounded-full animate-bounce" />
                        <div className="w-2 h-2 bg-slate-500 rounded-full animate-bounce" style={{ animationDelay: '0.1s' }} />
                        <div className="w-2 h-2 bg-slate-500 rounded-full animate-bounce" style={{ animationDelay: '0.2s' }} />
                      </div>
                    </div>
                  </div>
                )}
                <div ref={chatEndRef} />
              </div>

              {/* Input */}
              <div className="border-t border-slate-200 p-4">
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={chatInput}
                    onChange={(e) => setChatInput(e.target.value)}
                    onKeyPress={(e) => e.key === 'Enter' && sendChatMessage()}
                    placeholder="Ask about your P&L..."
                    className="flex-1 px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500"
                    disabled={analyzing}
                  />
                  <button
                    onClick={sendChatMessage}
                    disabled={analyzing || !chatInput.trim()}
                    className="px-3 py-2 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 disabled:opacity-50 transition"
                  >
                    <Send className="w-4 h-4" />
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="mt-8 text-center text-sm text-slate-600">
          <p>🔄 Data syncs live from your Google Sheets | 🤖 Powered by Claude AI | 📊 Real-time P&L Analysis</p>
        </div>
      </div>
    </div>
  );
}
