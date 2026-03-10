'use client';

import { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { 
  Book, Code, Copy, Check, ChevronDown, ChevronRight, 
  ArrowDownToLine, ArrowUpFromLine, RefreshCw, Trash2,
  Lock, Unlock, Key, FileJson, ExternalLink
} from 'lucide-react';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Separator } from '@/components/ui/separator';

interface APIParameter {
  name: string;
  type: string;
  required: boolean;
  description: string;
}

interface APIEndpoint {
  method: string;
  path: string;
  description: string;
  parameters?: APIParameter[];
  body?: Record<string, { type: string; required?: boolean; description?: string; default?: string }>;
  response: Record<string, unknown>;
  examples?: { request: string; response: string }[];
}

interface APIModule {
  name: string;
  description: string;
  endpoints: APIEndpoint[];
}

interface APIDocumentationData {
  title: string;
  version: string;
  baseUrl: string;
  authentication: {
    type: string;
    header: string;
    description: string;
  };
  modules: APIModule[];
  errorCodes: { code: string; description: string; httpStatus: number }[];
  responseFormat: {
    success: Record<string, unknown>;
    error: Record<string, unknown>;
  };
}

const MethodBadge = ({ method }: { method: string }) => {
  const colors: Record<string, string> = {
    GET: 'bg-green-500/10 text-green-600 border-green-500/20',
    POST: 'bg-blue-500/10 text-blue-600 border-blue-500/20',
    PUT: 'bg-amber-500/10 text-amber-600 border-amber-500/20',
    DELETE: 'bg-red-500/10 text-red-600 border-red-500/20',
    PATCH: 'bg-purple-500/10 text-purple-600 border-purple-500/20',
  };

  return (
    <Badge className={`${colors[method] || 'bg-gray-500/10 text-gray-600'} font-mono text-xs px-2 py-0.5`}>
      {method}
    </Badge>
  );
};

const MethodIcon = ({ method }: { method: string }) => {
  const icons: Record<string, React.ReactNode> = {
    GET: <ArrowDownToLine className="h-4 w-4 text-green-600" />,
    POST: <ArrowUpFromLine className="h-4 w-4 text-blue-600" />,
    PUT: <RefreshCw className="h-4 w-4 text-amber-600" />,
    DELETE: <Trash2 className="h-4 w-4 text-red-600" />,
  };
  return <>{icons[method] || <Code className="h-4 w-4" />}</>;
};

export default function APIDocumentation() {
  const [docs, setDocs] = useState<APIDocumentationData | null>(null);
  const [loading, setLoading] = useState(true);
  const [expandedModules, setExpandedModules] = useState<Set<string>>(new Set(['Authentication']));
  const [expandedEndpoints, setExpandedEndpoints] = useState<Set<string>>(new Set());
  const [copiedText, setCopiedText] = useState<string | null>(null);

  useEffect(() => {
    fetch('/api/docs')
      .then(res => res.json())
      .then(data => {
        setDocs(data.data);
        setLoading(false);
      })
      .catch(() => setLoading(false));
  }, []);

  const toggleModule = (moduleName: string) => {
    const newExpanded = new Set(expandedModules);
    if (newExpanded.has(moduleName)) {
      newExpanded.delete(moduleName);
    } else {
      newExpanded.add(moduleName);
    }
    setExpandedModules(newExpanded);
  };

  const toggleEndpoint = (endpointId: string) => {
    const newExpanded = new Set(expandedEndpoints);
    if (newExpanded.has(endpointId)) {
      newExpanded.delete(endpointId);
    } else {
      newExpanded.add(endpointId);
    }
    setExpandedEndpoints(newExpanded);
  };

  const copyToClipboard = (text: string) => {
    navigator.clipboard.writeText(text);
    setCopiedText(text);
    setTimeout(() => setCopiedText(null), 2000);
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-96">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-gray-900 dark:border-white"></div>
      </div>
    );
  }

  if (!docs) {
    return (
      <Card>
        <CardContent className="py-12 text-center text-gray-500">
          <Book className="w-12 h-12 mx-auto mb-4 opacity-50" />
          <p>Failed to load API documentation</p>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 dark:text-white flex items-center gap-3">
            <Book className="h-7 w-7" />
            {docs.title}
          </h1>
          <p className="text-gray-500 mt-1">Version {docs.version}</p>
        </div>
        <div className="flex items-center gap-2">
          <Badge variant="outline" className="text-sm">
            Base URL: {docs.baseUrl}
          </Badge>
        </div>
      </div>

      {/* Authentication Info */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Key className="h-5 w-5" />
            Authentication
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="flex items-center gap-4">
            <div className="flex items-center gap-2 px-3 py-1.5 bg-gray-100 dark:bg-gray-800 rounded-lg">
              <Lock className="h-4 w-4 text-amber-500" />
              <span className="font-medium">{docs.authentication.type}</span>
            </div>
            <code className="flex-1 px-3 py-1.5 bg-gray-900 text-green-400 rounded-lg text-sm font-mono">
              {docs.authentication.header}
            </code>
            <Button 
              variant="ghost" 
              size="icon"
              onClick={() => copyToClipboard(docs.authentication.header)}
            >
              {copiedText === docs.authentication.header ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
            </Button>
          </div>
          <p className="text-gray-500 text-sm mt-3">{docs.authentication.description}</p>
        </CardContent>
      </Card>

      {/* Response Format */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <FileJson className="h-5 w-5" />
            Response Format
          </CardTitle>
        </CardHeader>
        <CardContent>
          <Tabs defaultValue="success">
            <TabsList className="mb-4">
              <TabsTrigger value="success">Success Response</TabsTrigger>
              <TabsTrigger value="error">Error Response</TabsTrigger>
            </TabsList>
            <TabsContent value="success">
              <pre className="p-4 bg-gray-900 text-gray-100 rounded-lg overflow-x-auto text-sm">
                {JSON.stringify(docs.responseFormat.success, null, 2)}
              </pre>
            </TabsContent>
            <TabsContent value="error">
              <pre className="p-4 bg-gray-900 text-gray-100 rounded-lg overflow-x-auto text-sm">
                {JSON.stringify(docs.responseFormat.error, null, 2)}
              </pre>
            </TabsContent>
          </Tabs>
        </CardContent>
      </Card>

      {/* API Modules */}
      <div className="space-y-4">
        <h2 className="text-xl font-semibold text-gray-900 dark:text-white">API Endpoints</h2>
        
        <ScrollArea className="h-[600px] pr-4">
          {docs.modules.map((module) => (
            <Card key={module.name} className="mb-4">
              <CardHeader 
                className="cursor-pointer hover:bg-gray-50 dark:hover:bg-gray-800/50 transition-colors"
                onClick={() => toggleModule(module.name)}
              >
                <div className="flex items-center justify-between">
                  <div>
                    <CardTitle className="text-lg">{module.name}</CardTitle>
                    <CardDescription>{module.description}</CardDescription>
                  </div>
                  <div className="flex items-center gap-2">
                    <Badge variant="secondary">{module.endpoints.length} endpoints</Badge>
                    {expandedModules.has(module.name) ? (
                      <ChevronDown className="h-5 w-5 text-gray-400" />
                    ) : (
                      <ChevronRight className="h-5 w-5 text-gray-400" />
                    )}
                  </div>
                </div>
              </CardHeader>
              
              {expandedModules.has(module.name) && (
                <CardContent className="pt-0">
                  <Separator className="mb-4" />
                  <div className="space-y-3">
                    {module.endpoints.map((endpoint, idx) => {
                      const endpointId = `${module.name}-${idx}`;
                      const isExpanded = expandedEndpoints.has(endpointId);
                      
                      return (
                        <div 
                          key={endpointId}
                          className="border border-gray-200 dark:border-gray-700 rounded-lg"
                        >
                          <div 
                            className="flex items-center gap-3 p-3 cursor-pointer hover:bg-gray-50 dark:hover:bg-gray-800/50"
                            onClick={() => toggleEndpoint(endpointId)}
                          >
                            <MethodBadge method={endpoint.method} />
                            <code className="font-mono text-sm text-gray-900 dark:text-white flex-1">
                              {endpoint.path}
                            </code>
                            <span className="text-sm text-gray-500 hidden md:block">{endpoint.description}</span>
                            {isExpanded ? (
                              <ChevronDown className="h-4 w-4 text-gray-400" />
                            ) : (
                              <ChevronRight className="h-4 w-4 text-gray-400" />
                            )}
                          </div>
                          
                          {isExpanded && (
                            <div className="border-t border-gray-200 dark:border-gray-700 p-4 space-y-4">
                              {/* Parameters */}
                              {endpoint.parameters && endpoint.parameters.length > 0 && (
                                <div>
                                  <h4 className="font-medium text-sm text-gray-700 dark:text-gray-300 mb-2">Parameters</h4>
                                  <div className="bg-gray-50 dark:bg-gray-800/50 rounded-lg p-3">
                                    <table className="w-full text-sm">
                                      <thead>
                                        <tr className="text-left text-gray-500">
                                          <th className="pb-2">Name</th>
                                          <th className="pb-2">Type</th>
                                          <th className="pb-2">Required</th>
                                          <th className="pb-2">Description</th>
                                        </tr>
                                      </thead>
                                      <tbody>
                                        {endpoint.parameters.map((param) => (
                                          <tr key={param.name} className="border-t border-gray-200 dark:border-gray-700">
                                            <td className="py-2 font-mono text-gray-900 dark:text-white">{param.name}</td>
                                            <td className="py-2 text-gray-500">{param.type}</td>
                                            <td className="py-2">
                                              {param.required ? (
                                                <Badge variant="destructive" className="text-xs">Required</Badge>
                                              ) : (
                                                <Badge variant="outline" className="text-xs">Optional</Badge>
                                              )}
                                            </td>
                                            <td className="py-2 text-gray-500">{param.description}</td>
                                          </tr>
                                        ))}
                                      </tbody>
                                    </table>
                                  </div>
                                </div>
                              )}

                              {/* Request Body */}
                              {endpoint.body && (
                                <div>
                                  <h4 className="font-medium text-sm text-gray-700 dark:text-gray-300 mb-2">Request Body</h4>
                                  <div className="bg-gray-50 dark:bg-gray-800/50 rounded-lg p-3">
                                    <pre className="text-sm overflow-x-auto">
                                      {JSON.stringify(endpoint.body, null, 2)}
                                    </pre>
                                  </div>
                                </div>
                              )}

                              {/* Response */}
                              <div>
                                <h4 className="font-medium text-sm text-gray-700 dark:text-gray-300 mb-2">Response</h4>
                                <div className="bg-gray-900 text-gray-100 rounded-lg p-3">
                                  <pre className="text-sm overflow-x-auto">
                                    {JSON.stringify(endpoint.response, null, 2)}
                                  </pre>
                                </div>
                              </div>

                              {/* Examples */}
                              {endpoint.examples && endpoint.examples.length > 0 && (
                                <div>
                                  <h4 className="font-medium text-sm text-gray-700 dark:text-gray-300 mb-2">Example</h4>
                                  {endpoint.examples.map((example, exIdx) => (
                                    <div key={exIdx} className="space-y-2">
                                      <div className="bg-gray-50 dark:bg-gray-800/50 rounded-lg p-3">
                                        <div className="flex items-center justify-between mb-2">
                                          <span className="text-xs font-medium text-gray-500">Request</span>
                                          <Button 
                                            variant="ghost" 
                                            size="sm"
                                            onClick={() => copyToClipboard(example.request)}
                                          >
                                            {copiedText === example.request ? <Check className="h-3 w-3" /> : <Copy className="h-3 w-3" />}
                                          </Button>
                                        </div>
                                        <pre className="text-sm overflow-x-auto whitespace-pre-wrap">{example.request}</pre>
                                      </div>
                                      <div className="bg-gray-900 text-gray-100 rounded-lg p-3">
                                        <div className="flex items-center justify-between mb-2">
                                          <span className="text-xs font-medium text-gray-400">Response</span>
                                          <Button 
                                            variant="ghost" 
                                            size="sm"
                                            onClick={() => copyToClipboard(example.response)}
                                          >
                                            {copiedText === example.response ? <Check className="h-3 w-3 text-green-400" /> : <Copy className="h-3 w-3 text-gray-400" />}
                                          </Button>
                                        </div>
                                        <pre className="text-sm overflow-x-auto whitespace-pre-wrap text-green-400">{example.response}</pre>
                                      </div>
                                    </div>
                                  ))}
                                </div>
                              )}
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </CardContent>
              )}
            </Card>
          ))}
        </ScrollArea>
      </div>

      {/* Error Codes */}
      <Card>
        <CardHeader>
          <CardTitle>Error Codes</CardTitle>
          <CardDescription>Common error codes returned by the API</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="grid gap-2">
            {docs.errorCodes.map((err) => (
              <div key={err.code} className="flex items-center justify-between p-3 bg-gray-50 dark:bg-gray-800/50 rounded-lg">
                <div className="flex items-center gap-3">
                  <code className="font-mono text-sm text-red-600 dark:text-red-400">{err.code}</code>
                  <span className="text-gray-600 dark:text-gray-300">{err.description}</span>
                </div>
                <Badge variant="outline">HTTP {err.httpStatus}</Badge>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
