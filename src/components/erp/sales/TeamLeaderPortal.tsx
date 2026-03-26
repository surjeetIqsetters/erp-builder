'use client';

import React, { useState } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Progress } from '@/components/ui/progress';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import {
  Users, Target, TrendingUp, CheckCircle,
  Award, Clock, BarChart3, ChevronRight, Loader2
} from 'lucide-react';
import { useDashboardStats, useLeads } from '@/hooks/use-erp-api';
import { useAgentPerformance } from '@/hooks/use-analytics';
import { AgentPerformanceWidget, NextActionsWidget } from '@/components/analytics';

// Utility for class merging
const cn = (...classes: (string | boolean | undefined)[]) => classes.filter(Boolean).join(' ');

// Format currency
const formatCurrency = (amount: number) => {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  }).format(amount);
};

export function TeamLeaderPortal({ userId }: { userId?: string }) {
  const [activeTab, setActiveTab] = useState('dashboard');
  
  // Fetch real data from APIs
  const { data: dashboardStats, isLoading: statsLoading } = useDashboardStats();
  const { data: leadsData, isLoading: leadsLoading } = useLeads({ limit: 100 });
  
  // Fetch analytics data - agent performance for team
  const { data: agentPerformance, isLoading: perfLoading } = useAgentPerformance({
    refreshInterval: 300000 // Refresh every 5 minutes
  });

  const isLoading = statsLoading || leadsLoading || perfLoading;

  // Compute team stats from real data
  const teamStats = React.useMemo(() => {
    const stats = dashboardStats as any;
    if (stats) {
      return {
        target: 100000000,
        achieved: stats?.revenue?.collected || 0,
        teamBookings: stats?.bookings?.thisMonth || 0,
        teamRevenue: stats?.revenue?.collected || 0,
        leadsToAssign: stats?.leads?.pending || 0,
        activeAgents: agentPerformance?.teamStats?.totalAgents || 4,
      };
    }
    return {
      target: 100000000,
      achieved: 0,
      teamBookings: 0,
      teamRevenue: 0,
      leadsToAssign: 0,
      activeAgents: 4,
    };
  }, [dashboardStats, agentPerformance]);

  const targetAchievement = (teamStats.achieved / teamStats.target) * 100;

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-64">
        <Loader2 className="h-8 w-8 animate-spin text-gray-400" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Team Leader Header */}
      <Card className="bg-gradient-to-r from-purple-600 to-purple-500 text-white">
        <CardContent className="pt-6">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div className="flex items-center gap-4">
              <Avatar className="h-14 w-14 border-2 border-white/30">
                <AvatarFallback className="bg-white/20 text-white text-lg">
                  TL
                </AvatarFallback>
              </Avatar>
              <div>
                <h2 className="text-xl font-semibold">Team Leader</h2>
                <div className="flex items-center gap-2 text-purple-100 text-sm">
                  <span>Team of {teamStats.activeAgents} executives</span>
                  <span>•</span>
                  <span>{teamStats.leadsToAssign} leads to assign</span>
                </div>
              </div>
            </div>
            <div className="flex items-center gap-4">
              <div className="text-right">
                <p className="text-sm text-purple-100">Team Target</p>
                <p className="text-2xl font-bold">{targetAchievement.toFixed(1)}%</p>
              </div>
              <Progress value={targetAchievement} className="w-24 h-2 bg-white/20" />
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Quick Stats */}
      <div className="grid grid-cols-2 lg:grid-cols-5 gap-4">
        <Card className="card-hover">
          <CardContent className="pt-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-500">Team Target</p>
                <p className="text-lg font-bold text-gray-900">{formatCurrency(teamStats.target)}</p>
              </div>
              <Target className="h-5 w-5 text-purple-600" />
            </div>
          </CardContent>
        </Card>
        <Card className="card-hover">
          <CardContent className="pt-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-500">Team Achieved</p>
                <p className="text-lg font-bold text-green-600">{formatCurrency(teamStats.achieved)}</p>
              </div>
              <TrendingUp className="h-5 w-5 text-green-600" />
            </div>
          </CardContent>
        </Card>
        <Card className="card-hover">
          <CardContent className="pt-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-500">Team Bookings</p>
                <p className="text-2xl font-bold text-gray-900">{teamStats.teamBookings}</p>
              </div>
              <CheckCircle className="h-5 w-5 text-blue-600" />
            </div>
          </CardContent>
        </Card>
        <Card className="card-hover">
          <CardContent className="pt-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-500">Active Agents</p>
                <p className="text-2xl font-bold text-gray-900">{teamStats.activeAgents}</p>
              </div>
              <Users className="h-5 w-5 text-purple-600" />
            </div>
          </CardContent>
        </Card>
        <Card className="card-hover">
          <CardContent className="pt-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-500">Leads to Assign</p>
                <p className="text-2xl font-bold text-orange-600">{teamStats.leadsToAssign}</p>
              </div>
              <Clock className="h-5 w-5 text-orange-600" />
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Main Tabs */}
      <Tabs value={activeTab} onValueChange={setActiveTab}>
        <TabsList className="bg-gray-100 dark:bg-gray-800 p-1">
          <TabsTrigger value="dashboard">Dashboard</TabsTrigger>
          <TabsTrigger value="performance">Team Performance</TabsTrigger>
          <TabsTrigger value="actions">Team Actions</TabsTrigger>
          <TabsTrigger value="analytics">Analytics</TabsTrigger>
        </TabsList>

        {/* Dashboard Tab */}
        <TabsContent value="dashboard" className="mt-6">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Team Performance Summary */}
            <Card>
              <CardHeader>
                <CardTitle>Team Performance Summary</CardTitle>
                <CardDescription>Multi-dimensional scoring (Activity 30%, Effectiveness 40%, Target 30%)</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  <div className="p-4 bg-purple-50 rounded-lg">
                    <h4 className="font-medium text-purple-900 mb-2">Team Composite Score</h4>
                    <div className="flex items-center gap-4">
                      <span className="text-3xl font-bold text-purple-600">
                        {agentPerformance?.teamStats?.avgCompositeScore?.toFixed(0) || 0}
                      </span>
                      <Progress value={agentPerformance?.teamStats?.avgCompositeScore || 0} className="flex-1 h-3" />
                    </div>
                  </div>
                  
                  <div className="grid grid-cols-2 gap-4">
                    <div className="p-3 bg-blue-50 rounded-lg text-center">
                      <p className="text-2xl font-bold text-blue-600">
                        {agentPerformance?.teamStats?.avgActivityScore?.toFixed(0) || 0}
                      </p>
                      <p className="text-sm text-blue-700">Activity Score</p>
                    </div>
                    <div className="p-3 bg-green-50 rounded-lg text-center">
                      <p className="text-2xl font-bold text-green-600">
                        {agentPerformance?.teamStats?.avgEffectivenessScore?.toFixed(0) || 0}
                      </p>
                      <p className="text-sm text-green-700">Effectiveness Score</p>
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* Top Performers */}
            <Card>
              <CardHeader>
                <CardTitle>Top Performers</CardTitle>
                <CardDescription>Highest scoring team members</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="space-y-3">
                  {agentPerformance?.topPerformers?.map((performer: any) => (
                    <div key={performer.agent_id} className="flex items-center justify-between p-3 bg-yellow-50 rounded-lg">
                      <div className="flex items-center gap-3">
                        <div className={`w-8 h-8 rounded-full flex items-center justify-center text-white font-bold ${
                          performer.rank === 1 ? 'bg-yellow-500' : 
                          performer.rank === 2 ? 'bg-gray-400' : 'bg-orange-400'
                        }`}>
                          {performer.rank}
                        </div>
                        <div>
                          <p className="font-medium text-gray-900">{performer.agent_name}</p>
                          <p className="text-xs text-gray-500">
                            {performer.bookings_this_month} bookings
                          </p>
                        </div>
                      </div>
                      <div className="text-right">
                        <p className="font-bold text-green-600">{performer.composite_score?.toFixed(0)}</p>
                        <p className="text-xs text-gray-500">Score</p>
                      </div>
                    </div>
                  ))}
                  {(!agentPerformance?.topPerformers || agentPerformance.topPerformers.length === 0) && (
                    <div className="text-center text-gray-500 py-4">
                      No performance data available yet
                    </div>
                  )}
                </div>
              </CardContent>
            </Card>

            {/* Needs Attention */}
            {agentPerformance?.needsAttention?.length > 0 && (
              <Card className="border-orange-200">
                <CardHeader>
                  <CardTitle className="text-orange-700">Needs Attention</CardTitle>
                  <CardDescription>Team members who need coaching</CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="space-y-3">
                    {agentPerformance.needsAttention.map((agent: any) => (
                      <div key={agent.agent_id} className="p-3 bg-orange-50 rounded-lg border border-orange-200">
                        <p className="font-medium text-gray-900">{agent.agent_name}</p>
                        <p className="text-sm text-orange-600">{agent.issues?.join(', ')}</p>
                        <p className="text-xs text-gray-500 mt-1">Score: {agent.composite_score?.toFixed(0)}</p>
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>
            )}

            {/* Team Summary */}
            <Card>
              <CardHeader>
                <CardTitle>Team Summary</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <span className="text-gray-600">Total Team Revenue</span>
                    <span className="font-semibold text-green-600">{formatCurrency(teamStats.teamRevenue)}</span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-gray-600">Team Bookings</span>
                    <span className="font-semibold">{teamStats.teamBookings}</span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-gray-600">Target Achievement</span>
                    <span className="font-semibold">{targetAchievement.toFixed(1)}%</span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-gray-600">Leads Pending Assignment</span>
                    <span className="font-semibold text-orange-600">{teamStats.leadsToAssign}</span>
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* Score Distribution */}
            <Card>
              <CardHeader>
                <CardTitle>Score Distribution</CardTitle>
                <CardDescription>Team performance breakdown</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="flex items-center gap-2">
                      <span className="w-3 h-3 rounded-full bg-green-500"></span>
                      <span className="text-gray-600">Excellent (80+)</span>
                    </span>
                    <span className="font-semibold">{agentPerformance?.scoreDistribution?.excellent || 0}</span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="flex items-center gap-2">
                      <span className="w-3 h-3 rounded-full bg-blue-500"></span>
                      <span className="text-gray-600">Good (60-79)</span>
                    </span>
                    <span className="font-semibold">{agentPerformance?.scoreDistribution?.good || 0}</span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="flex items-center gap-2">
                      <span className="w-3 h-3 rounded-full bg-yellow-500"></span>
                      <span className="text-gray-600">Average (40-59)</span>
                    </span>
                    <span className="font-semibold">{agentPerformance?.scoreDistribution?.average || 0}</span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="flex items-center gap-2">
                      <span className="w-3 h-3 rounded-full bg-red-500"></span>
                      <span className="text-gray-600">Needs Improvement (&lt;40)</span>
                    </span>
                    <span className="font-semibold">{agentPerformance?.scoreDistribution?.poor || 0}</span>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        {/* Performance Tab */}
        <TabsContent value="performance" className="mt-6">
          <AgentPerformanceWidget />
        </TabsContent>

        {/* Team Actions Tab */}
        <TabsContent value="actions" className="mt-6">
          <NextActionsWidget limit={30} />
        </TabsContent>

        {/* Analytics Tab */}
        <TabsContent value="analytics" className="mt-6">
          <Card>
            <CardHeader>
              <CardTitle>Team Analytics</CardTitle>
              <CardDescription>Performance metrics and insights from multi-dimensional scoring</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="space-y-4">
                  <h4 className="font-medium">Performance Metrics</h4>
                  <div className="space-y-3">
                    <div className="flex justify-between items-center">
                      <span className="text-gray-600">Total Revenue Generated</span>
                      <span className="font-semibold">{formatCurrency(agentPerformance?.teamStats?.totalRevenue || 0)}</span>
                    </div>
                    <div className="flex justify-between items-center">
                      <span className="text-gray-600">Total Bookings</span>
                      <span className="font-semibold">{agentPerformance?.teamStats?.totalBookings || 0}</span>
                    </div>
                    <div className="flex justify-between items-center">
                      <span className="text-gray-600">Target Achievement</span>
                      <span className="font-semibold">{agentPerformance?.teamStats?.targetAchievement?.toFixed(1) || 0}%</span>
                    </div>
                  </div>
                </div>
                <div className="space-y-4">
                  <h4 className="font-medium">Algorithm Details</h4>
                  <div className="p-4 bg-gray-50 rounded-lg text-sm">
                    <p className="font-medium mb-2">Agent Performance Scoring</p>
                    <ul className="space-y-1 text-gray-600">
                      <li>• Activity Score (30%): Calls, emails, meetings, visits</li>
                      <li>• Effectiveness Score (40%): Conversion rate, response time</li>
                      <li>• Target Achievement (30%): Revenue vs. target</li>
                    </ul>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}

export default TeamLeaderPortal;
