'use client';

import React from 'react';
import { useSalesForecast } from '@/hooks/use-analytics';

interface SalesForecastWidgetProps {
  days?: number;
  showChart?: boolean;
}

export function SalesForecastWidget({ days = 30, showChart = true }: SalesForecastWidgetProps) {
  const { data, isLoading, error, refetch } = useSalesForecast({ days });

  if (isLoading) {
    return (
      <div className="bg-white rounded-lg shadow p-4">
        <div className="animate-pulse">
          <div className="h-4 bg-gray-200 rounded w-1/3 mb-4"></div>
          <div className="h-32 bg-gray-100 rounded"></div>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="bg-white rounded-lg shadow p-4">
        <div className="text-red-600">Error: {error.message}</div>
        <button onClick={refetch} className="mt-2 text-blue-600 hover:underline text-sm">
          Retry
        </button>
      </div>
    );
  }

  if (!data) return null;

  const trendColor = data.trend.direction === 'UPWARD' ? 'text-green-600' : 
                     data.trend.direction === 'DOWNWARD' ? 'text-red-600' : 'text-gray-600';
  const trendIcon = data.trend.direction === 'UPWARD' ? '↑' : 
                    data.trend.direction === 'DOWNWARD' ? '↓' : '→';
  
  const reliabilityColor = data.modelQuality.reliability === 'HIGH' ? 'bg-green-100 text-green-800' :
                           data.modelQuality.reliability === 'MEDIUM' ? 'bg-yellow-100 text-yellow-800' : 
                           'bg-red-100 text-red-800';

  return (
    <div className="bg-white rounded-lg shadow">
      <div className="p-4 border-b">
        <div className="flex justify-between items-center mb-4">
          <h3 className="text-lg font-semibold text-gray-900">Sales Forecast</h3>
          <span className={`px-2 py-1 text-xs font-medium rounded ${reliabilityColor}`}>
            {data.modelQuality.reliability} RELIABILITY
          </span>
        </div>

        {/* Key metrics */}
        <div className="grid grid-cols-3 gap-4">
          <div className="text-center p-3 bg-gray-50 rounded">
            <div className={`text-2xl font-bold ${trendColor}`}>
              {trendIcon} {data.trend.daily_change_pct}
            </div>
            <div className="text-xs text-gray-500">Daily Change</div>
          </div>
          <div className="text-center p-3 bg-gray-50 rounded">
            <div className="text-2xl font-bold text-gray-900">
              ₹{(data.summary.total_predicted_revenue / 10000000).toFixed(1)}Cr
            </div>
            <div className="text-xs text-gray-500">{days}-Day Forecast</div>
          </div>
          <div className="text-center p-3 bg-gray-50 rounded">
            <div className="text-2xl font-bold text-gray-900">
              ₹{(data.summary.avg_daily_revenue / 100000).toFixed(1)}L
            </div>
            <div className="text-xs text-gray-500">Avg Daily</div>
          </div>
        </div>
      </div>

      {/* Trend interpretation */}
      <div className="p-4 bg-blue-50 border-b">
        <div className="text-sm text-blue-800">
          <strong>Trend:</strong> {data.trend.interpretation}
        </div>
      </div>

      {/* Model info */}
      <div className="p-4 border-b">
        <div className="flex justify-between text-sm">
          <div>
            <span className="text-gray-500">Model:</span>{' '}
            <span className="font-medium">{data.model.equation}</span>
          </div>
          <div>
            <span className="text-gray-500">R²:</span>{' '}
            <span className="font-medium">{(data.modelQuality.r_squared * 100).toFixed(1)}%</span>
          </div>
        </div>
      </div>

      {/* Prediction table */}
      <div className="overflow-x-auto max-h-64">
        <table className="min-w-full text-sm">
          <thead className="bg-gray-50 sticky top-0">
            <tr>
              <th className="px-4 py-2 text-left text-xs font-medium text-gray-500">Date</th>
              <th className="px-4 py-2 text-right text-xs font-medium text-gray-500">Predicted</th>
              <th className="px-4 py-2 text-right text-xs font-medium text-gray-500">Range</th>
            </tr>
          </thead>
          <tbody className="divide-y">
            {data.predictions.slice(0, 14).map((pred, i) => (
              <tr key={i} className="hover:bg-gray-50">
                <td className="px-4 py-2 text-gray-900">
                  {new Date(pred.date).toLocaleDateString('en-IN', { day: '2-digit', month: 'short' })}
                </td>
                <td className="px-4 py-2 text-right font-medium text-gray-900">
                  ₹{(pred.predicted_revenue / 100000).toFixed(1)}L
                </td>
                <td className="px-4 py-2 text-right text-xs text-gray-500">
                  ₹{(pred.confidence_lower / 100000).toFixed(1)}L - ₹{(pred.confidence_upper / 100000).toFixed(1)}L
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Algorithm info */}
      <div className="p-3 bg-gray-50 text-xs text-gray-500">
        Algorithm: {data.model.type} | Sample: {data.modelQuality.sample_size} days
      </div>
    </div>
  );
}

export default SalesForecastWidget;
