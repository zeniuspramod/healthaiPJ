"use client";

import { useState } from "react";
import { Button } from "@/components/ui";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui";
import { RadioGroup, RadioGroupItem } from "@/components/ui";
import { Label } from "@/components/ui";
import { Input } from "@/components/ui";
import { Switch } from "@/components/ui";
import { Alert, AlertDescription } from "@/components/ui";
import {
  Database,
  CheckCircle,
  XCircle,
  Loader2,
  Wifi,
  AlertCircle,
  Eye,
  EyeOff,
  RefreshCw
} from "lucide-react";
import { useToast } from "@/components/ui";

interface DatabaseProvisioningWizardProps {
  tenantId: string;
  tenantName: string;
  onSuccess: () => void;
}

interface DatabaseConfig {
  host: string;
  port: number;
  username: string;
  password: string;
  ssl?: boolean;
}

interface ConnectionTestResult {
  success: boolean;
  message: string;
  databaseVersion?: string;
  latency?: number;
  error?: string;
}

interface ProvisioningState {
  status: 'idle' | 'provisioning' | 'complete' | 'error' | 'partial';
  error?: string;
  partialState?: PartialProvisioningState;
}

interface PartialProvisioningState {
  isPartiallyProvisioned: boolean;
  postgresqlResourcesExist: boolean;
  configurationSaved: boolean;
  tenantDatabaseName: string;
  tenantUsername: string;
  canRecover: boolean;
  canCleanup: boolean;
  recommendation: 'recover' | 'cleanup' | 'none';
}

export function DatabaseProvisioningWizard({ tenantId, tenantName, onSuccess }: DatabaseProvisioningWizardProps) {
  const { toast } = useToast();

  // Configuration state
  const [provisioningMode, setProvisioningMode] = useState<'existing' | 'new'>('existing');
  const [databaseConfig, setDatabaseConfig] = useState<DatabaseConfig>({
    host: '',
    port: 5432,
    username: '',
    password: '',
    ssl: true,
  });

  // Connection test state
  const [connectionTestStatus, setConnectionTestStatus] = useState<'idle' | 'testing' | 'success' | 'error'>('idle');
  const [connectionTestResult, setConnectionTestResult] = useState<ConnectionTestResult | null>(null);

  // Provisioning state
  const [provisioningState, setProvisioningState] = useState<ProvisioningState>({
    status: 'idle'
  });

  // Recovery state
  const [isRecovering, setIsRecovering] = useState(false);

  // UI state
  const [showPassword, setShowPassword] = useState(false);

  const handleConfigChange = (field: keyof DatabaseConfig, value: string | number | boolean) => {
    setDatabaseConfig(prev => ({ ...prev, [field]: value }));

    // Reset connection test when config changes
    if (connectionTestStatus !== 'idle') {
      setConnectionTestStatus('idle');
      setConnectionTestResult(null);
    }
  };

  const handleModeChange = (mode: 'existing' | 'new') => {
    setProvisioningMode(mode);

    // Reset connection test when switching modes
    if (connectionTestStatus !== 'idle') {
      setConnectionTestStatus('idle');
      setConnectionTestResult(null);
    }

    // Clear database fields when switching to new provisioning mode
    if (mode === 'new') {
      setDatabaseConfig({
        host: '',
        port: 5432,
        username: '',
        password: '',
        ssl: true,
      });
    }
  };

  const handleTestConnection = async () => {
    if (!databaseConfig.host || !databaseConfig.port || databaseConfig.port <= 0 || !databaseConfig.username || !databaseConfig.password) {
      setConnectionTestStatus('error');
      setConnectionTestResult({
        success: false,
        message: 'Validation failed',
        error: 'Please fill in all required PostgreSQL connection fields before testing the connection.'
      });
      return;
    }

    setConnectionTestStatus('testing');
    setConnectionTestResult(null);

    try {
      const testConfig = {
        host: databaseConfig.host,
        port: databaseConfig.port,
        database: 'postgres', // Connect to default postgres database for admin connection test
        username: databaseConfig.username,
        password: databaseConfig.password,
        ssl: databaseConfig.ssl ?? true
      };

      const response = await fetch('/api/database/test-connection', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(testConfig),
      });

      const result = await response.json();
      setConnectionTestResult(result);
      setConnectionTestStatus(result.success ? 'success' : 'error');
    } catch (error) {
      const errorResult: ConnectionTestResult = {
        success: false,
        message: 'Connection test failed',
        error: error instanceof Error ? error.message : 'Unknown error occurred'
      };
      setConnectionTestResult(errorResult);
      setConnectionTestStatus('error');
    }
  };

  const handleProvisionDatabase = async () => {
    setProvisioningState({ status: 'provisioning' });

    try {
      const response = await fetch(`/api/tenants/${tenantId}/database/provision`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          mode: provisioningMode,
          ...(provisioningMode === 'existing' && { connectionConfig: databaseConfig })
        }),
      });

      if (response.ok) {
        await response.json(); // Parse response but don't store if not used
        setProvisioningState({ status: 'complete' });

        toast({
          title: "Success",
          description: provisioningMode === 'new'
            ? "New database instance provisioned successfully"
            : "Database configured successfully in existing PostgreSQL instance",
        });

        // Call success callback after a short delay to show success state
        setTimeout(() => {
          onSuccess();
        }, 1500);
      } else {
        const errorData = await response.json();

        // Check if this might be a partial provisioning scenario
        if (provisioningMode === 'existing' && errorData.error?.code === 'PROVISIONING_ERROR') {
          await checkForPartialProvisioning();
        } else {
          throw new Error(errorData.error?.message || errorData.error || 'Failed to provision database');
        }
      }
    } catch (error) {
      setProvisioningState({
        status: 'error',
        error: error instanceof Error ? error.message : 'Unknown error occurred'
      });

      toast({
        title: "Provisioning Failed",
        description: error instanceof Error ? error.message : 'Unknown error occurred',
        variant: "destructive",
      });
    }
  };

  const checkForPartialProvisioning = async () => {
    try {
      const response = await fetch(`/api/tenants/${tenantId}/database/recover`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          action: 'diagnose',
          connectionConfig: databaseConfig
        }),
      });

      if (response.ok) {
        const result = await response.json();
        if (result.state.isPartiallyProvisioned) {
          setProvisioningState({
            status: 'partial',
            partialState: result.state,
            error: 'Database was partially created but configuration failed to save. You can recover the existing database or clean up and retry.'
          });
          return;
        }
      }

      // If not partial provisioning, show regular error
      setProvisioningState({
        status: 'error',
        error: 'Database provisioning failed. Please check your connection details and try again.'
      });
    } catch (error) {
      setProvisioningState({
        status: 'error',
        error: 'Database provisioning failed. Please check your connection details and try again.'
      });
    }
  };

  const handleRecoverDatabase = async () => {
    setIsRecovering(true);

    try {
      const response = await fetch(`/api/tenants/${tenantId}/database/recover`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          action: 'recover',
          connectionConfig: databaseConfig
        }),
      });

      if (response.ok) {
        setProvisioningState({ status: 'complete' });

        toast({
          title: "Recovery Successful",
          description: "Database configuration has been recovered successfully",
        });

        // Call success callback after a short delay to show success state
        setTimeout(() => {
          onSuccess();
        }, 1500);
      } else {
        const errorData = await response.json();
        throw new Error(errorData.error?.message || 'Recovery failed');
      }
    } catch (error) {
      setProvisioningState({
        status: 'error',
        error: error instanceof Error ? error.message : 'Recovery failed'
      });

      toast({
        title: "Recovery Failed",
        description: error instanceof Error ? error.message : 'Recovery failed',
        variant: "destructive",
      });
    } finally {
      setIsRecovering(false);
    }
  };

  const handleCleanupAndRetry = async () => {
    setIsRecovering(true);

    try {
      // First cleanup
      const cleanupResponse = await fetch(`/api/tenants/${tenantId}/database/recover`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          action: 'cleanup',
          connectionConfig: databaseConfig
        }),
      });

      if (!cleanupResponse.ok) {
        const errorData = await cleanupResponse.json();
        throw new Error(errorData.error?.message || 'Cleanup failed');
      }

      // Then retry provisioning
      const provisionResponse = await fetch(`/api/tenants/${tenantId}/database/provision`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          mode: provisioningMode,
          connectionConfig: databaseConfig
        }),
      });

      if (provisionResponse.ok) {
        setProvisioningState({ status: 'complete' });

        toast({
          title: "Success",
          description: "Database cleaned up and provisioned successfully",
        });

        // Call success callback after a short delay to show success state
        setTimeout(() => {
          onSuccess();
        }, 1500);
      } else {
        const errorData = await provisionResponse.json();
        throw new Error(errorData.error?.message || 'Provisioning failed after cleanup');
      }
    } catch (error) {
      setProvisioningState({
        status: 'error',
        error: error instanceof Error ? error.message : 'Cleanup and retry failed'
      });

      toast({
        title: "Operation Failed",
        description: error instanceof Error ? error.message : 'Cleanup and retry failed',
        variant: "destructive",
      });
    } finally {
      setIsRecovering(false);
    }
  };

  const canProceed = () => {
    if (provisioningMode === 'new') {
      return true; // No configuration needed for new provisioning
    } else {
      return databaseConfig.host &&
        databaseConfig.port > 0 &&
        databaseConfig.username &&
        databaseConfig.password &&
        connectionTestStatus === 'success';
    }
  };

  if (provisioningState.status === 'complete') {
    return (
      <div className="text-center py-8">
        <CheckCircle className="h-16 w-16 mx-auto text-green-600 mb-4" />
        <h3 className="text-lg font-semibold text-green-800 mb-2">Database Provisioned Successfully!</h3>
        <p className="text-green-600 mb-4">
          {provisioningMode === 'new'
            ? 'A new database instance has been created for this tenant.'
            : 'Database has been configured in the existing PostgreSQL instance.'}
        </p>
        <div className="animate-pulse text-sm text-muted-foreground">
          Loading database configuration...
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="text-center py-4">
        <Database className="h-12 w-12 mx-auto text-muted-foreground mb-4" />
        <h3 className="text-lg font-semibold text-[#1E3A5F] mb-2">Configure Database for {tenantName}</h3>
        <p className="text-muted-foreground">
          This tenant requires database configuration. Choose your preferred provisioning method.
        </p>
      </div>

      {/* Provisioning Mode Selection */}
      <Card>
        <CardHeader>
          <CardTitle className="text-[#1E3A5F]">Database Provisioning Method</CardTitle>
          <CardDescription>
            Choose how you want to set up the database for this isolated tenant
          </CardDescription>
        </CardHeader>
        <CardContent>
          <RadioGroup
            value={provisioningMode}
            onValueChange={(value: string) => handleModeChange(value as 'existing' | 'new')}
          >
            <div className="flex items-center space-x-2">
              <RadioGroupItem value="existing" id="existing-db" />
              <Label htmlFor="existing-db" className="cursor-pointer">
                Use Existing PostgreSQL Instance
              </Label>
            </div>
            <div className="flex items-center space-x-2">
              <RadioGroupItem value="new" id="new-db" />
              <Label htmlFor="new-db" className="cursor-pointer">
                Provision New Database Instance
              </Label>
            </div>
          </RadioGroup>
        </CardContent>
      </Card>

      {/* New Database Provisioning Information */}
      {provisioningMode === 'new' && (
        <Card>
          <CardContent className="pt-6">
            <div className="space-y-3 p-4 bg-blue-50 border border-blue-200 rounded-lg">
              <div className="flex items-start gap-3">
                <Database className="h-6 w-6 text-blue-600 mt-0.5" />
                <div>
                  <h4 className="text-md font-medium text-blue-800">Automatic Database Provisioning</h4>
                  <p className="text-sm text-blue-600 mt-1">
                    A new PostgreSQL database instance will be automatically provisioned for this tenant.
                  </p>
                  <div className="mt-3 space-y-2">
                    <div className="text-sm text-blue-700">
                      <strong>What will happen:</strong>
                    </div>
                    <ul className="text-sm text-blue-700 space-y-1 ml-4">
                      <li>• Database instance will be provisioned with tenant-specific naming</li>
                      <li>• Secure credentials will be automatically generated</li>
                      <li>• Database configuration will be stored securely</li>
                      <li>• Database schema will be initialized</li>
                    </ul>
                  </div>
                </div>
              </div>

              <div className="p-3 bg-green-50 border border-green-200 rounded-lg">
                <p className="text-sm text-green-800">
                  <strong>No configuration required:</strong> Database provisioning will occur automatically
                  using the tenant ID for proper naming and credential generation.
                </p>
              </div>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Existing Database Configuration */}
      {provisioningMode === 'existing' && (
        <Card>
          <CardHeader>
            <CardTitle className="text-[#1E3A5F]">PostgreSQL Connection Details</CardTitle>
            <CardDescription>
              Provide connection details for an existing PostgreSQL instance.
              The system will create a new database and user within this instance for the tenant.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <Alert>
              <AlertCircle className="h-4 w-4" />
              <AlertDescription>
                <strong>PostgreSQL Admin Connection:</strong> The provided user must have privileges to create databases and users.
              </AlertDescription>
            </Alert>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="host">PostgreSQL Host *</Label>
                <Input
                  id="host"
                  value={databaseConfig.host}
                  onChange={(e) => handleConfigChange('host', e.target.value)}
                  placeholder="localhost or IP address"
                  required
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="port">PostgreSQL Port *</Label>
                <Input
                  id="port"
                  type="number"
                  value={databaseConfig.port}
                  onChange={(e) => handleConfigChange('port', parseInt(e.target.value) || 5432)}
                  placeholder="5432"
                  min="1"
                  max="65535"
                  required
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="username">Admin Username *</Label>
                <Input
                  id="username"
                  value={databaseConfig.username}
                  onChange={(e) => handleConfigChange('username', e.target.value)}
                  placeholder="postgres"
                  required
                />
                <p className="text-xs text-muted-foreground">
                  PostgreSQL admin user with database creation privileges
                </p>
              </div>

              <div className="space-y-2">
                <Label htmlFor="password">Admin Password *</Label>
                <div className="relative">
                  <Input
                    id="password"
                    type={showPassword ? "text" : "password"}
                    value={databaseConfig.password}
                    onChange={(e) => handleConfigChange('password', e.target.value)}
                    placeholder="Enter admin password"
                    required
                  />
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    className="absolute right-0 top-0 h-full px-3 py-2 hover:bg-transparent"
                    onClick={() => setShowPassword(!showPassword)}
                  >
                    {showPassword ? (
                      <EyeOff className="h-4 w-4" />
                    ) : (
                      <Eye className="h-4 w-4" />
                    )}
                  </Button>
                </div>
                <p className="text-xs text-muted-foreground">
                  Password for the PostgreSQL admin user
                </p>
              </div>

              <div className="space-y-2 md:col-span-2">
                <div className="flex items-center space-x-2">
                  <Switch
                    id="ssl"
                    checked={databaseConfig.ssl}
                    onCheckedChange={(checked) => handleConfigChange('ssl', checked)}
                  />
                  <Label htmlFor="ssl">Use SSL connection (recommended)</Label>
                </div>
              </div>
            </div>

            {/* Test Connection Section */}
            <div className="space-y-3 pt-4 border-t">
              <div className="flex items-center justify-between">
                <h4 className="text-md font-medium text-[#1E3A5F]">Connection Test</h4>
                <Button
                  type="button"
                  variant="outline"
                  onClick={handleTestConnection}
                  disabled={connectionTestStatus === 'testing' || !databaseConfig.host || !databaseConfig.port || databaseConfig.port <= 0 || !databaseConfig.username || !databaseConfig.password}
                  className="flex items-center gap-2"
                >
                  {connectionTestStatus === 'testing' ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <Wifi className="h-4 w-4" />
                  )}
                  {connectionTestStatus === 'testing' ? 'Testing...' : 'Test Connection'}
                </Button>
              </div>

              {/* Connection Test Results */}
              {connectionTestResult && (
                <div className={`p-3 rounded-lg border ${connectionTestResult.success
                    ? 'bg-green-50 border-green-200'
                    : 'bg-red-50 border-red-200'
                  }`}>
                  <div className="flex items-start gap-2">
                    {connectionTestResult.success ? (
                      <CheckCircle className="h-5 w-5 text-green-600 mt-0.5" />
                    ) : (
                      <XCircle className="h-5 w-5 text-red-600 mt-0.5" />
                    )}
                    <div className="flex-1">
                      <p className={`font-medium ${connectionTestResult.success ? 'text-green-800' : 'text-red-800'
                        }`}>
                        {connectionTestResult.message}
                      </p>

                      {connectionTestResult.success && connectionTestResult.databaseVersion && (
                        <p className="text-sm text-green-700 mt-1">
                          Database Version: {connectionTestResult.databaseVersion}
                        </p>
                      )}

                      {connectionTestResult.success && connectionTestResult.latency && (
                        <p className="text-sm text-green-700">
                          Connection Time: {connectionTestResult.latency}ms
                        </p>
                      )}

                      {!connectionTestResult.success && connectionTestResult.error && (
                        <p className="text-sm text-red-700 mt-1">
                          {connectionTestResult.error}
                        </p>
                      )}
                    </div>
                  </div>
                </div>
              )}

              <Alert>
                <AlertCircle className="h-4 w-4" />
                <AlertDescription>
                  <strong>Connection Requirements:</strong> The PostgreSQL instance must be accessible from this server.
                  The admin user must have privileges to create databases and users. Ensure firewall rules allow connections on the specified port.
                </AlertDescription>
              </Alert>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Error Display */}
      {provisioningState.status === 'error' && (
        <Alert variant="destructive">
          <XCircle className="h-4 w-4" />
          <AlertDescription>
            <strong>Provisioning Failed:</strong> {provisioningState.error}
          </AlertDescription>
        </Alert>
      )}

      {/* Partial Provisioning Recovery */}
      {provisioningState.status === 'partial' && provisioningState.partialState && (
        <Card>
          <CardHeader>
            <CardTitle className="text-[#FF6B35] flex items-center gap-2">
              <AlertCircle className="h-5 w-5" />
              Partial Provisioning Detected
            </CardTitle>
            <CardDescription>
              The database was created in PostgreSQL but the configuration wasn't saved properly.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="p-4 bg-yellow-50 border border-yellow-200 rounded-lg">
              <div className="space-y-2">
                <p className="text-sm text-yellow-800">
                  <strong>What happened:</strong> The PostgreSQL database and user were created successfully,
                  but there was an error saving the configuration to the system.
                </p>
                <div className="text-sm text-yellow-700">
                  <p>• Database: <code>{provisioningState.partialState.tenantDatabaseName}</code></p>
                  <p>• User: <code>{provisioningState.partialState.tenantUsername}</code></p>
                  <p>• PostgreSQL Resources: ✅ Created</p>
                  <p>• System Configuration: ❌ Not saved</p>
                </div>
              </div>
            </div>

            <div className="space-y-3">
              <h4 className="font-medium text-[#1E3A5F]">Recovery Options</h4>

              {provisioningState.partialState.canRecover && (
                <div className="p-3 bg-green-50 border border-green-200 rounded-lg">
                  <div className="flex items-start gap-3">
                    <CheckCircle className="h-5 w-5 text-green-600 mt-0.5" />
                    <div className="flex-1">
                      <p className="font-medium text-green-800">Option 1: Recover Existing Database</p>
                      <p className="text-sm text-green-700 mt-1">
                        Keep the created database and save the configuration. A new password will be generated for security.
                      </p>
                      <Button
                        onClick={handleRecoverDatabase}
                        disabled={isRecovering}
                        className="mt-2 bg-green-600 hover:bg-green-700"
                        size="sm"
                      >
                        {isRecovering ? (
                          <>
                            <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                            Recovering...
                          </>
                        ) : (
                          'Recover Database'
                        )}
                      </Button>
                    </div>
                  </div>
                </div>
              )}

              {provisioningState.partialState.canCleanup && (
                <div className="p-3 bg-blue-50 border border-blue-200 rounded-lg">
                  <div className="flex items-start gap-3">
                    <RefreshCw className="h-5 w-5 text-blue-600 mt-0.5" />
                    <div className="flex-1">
                      <p className="font-medium text-blue-800">Option 2: Clean Up and Retry</p>
                      <p className="text-sm text-blue-700 mt-1">
                        Remove the partially created database and start fresh. This is the safest option.
                      </p>
                      <Button
                        onClick={handleCleanupAndRetry}
                        disabled={isRecovering}
                        variant="outline"
                        className="mt-2 border-blue-300 text-blue-700 hover:bg-blue-100"
                        size="sm"
                      >
                        {isRecovering ? (
                          <>
                            <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                            Cleaning up...
                          </>
                        ) : (
                          'Clean Up & Retry'
                        )}
                      </Button>
                    </div>
                  </div>
                </div>
              )}
            </div>

            <Alert>
              <AlertCircle className="h-4 w-4" />
              <AlertDescription>
                <strong>Recommendation:</strong> {
                  provisioningState.partialState.recommendation === 'recover'
                    ? 'Try recovering the existing database first. If that fails, use clean up and retry.'
                    : 'Use clean up and retry for the most reliable result.'
                }
              </AlertDescription>
            </Alert>
          </CardContent>
        </Card>
      )}

      {/* Action Buttons */}
      {provisioningState.status !== 'partial' && (
        <div className="flex gap-3 pt-4">
          <Button
            onClick={handleProvisionDatabase}
            disabled={!canProceed() || provisioningState.status === 'provisioning'}
            className="flex-1 bg-[#FF6B35] hover:bg-[#FF6B35]/90"
          >
            {provisioningState.status === 'provisioning' ? (
              <>
                <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                {provisioningMode === 'new' ? 'Provisioning Database...' : 'Configuring Database...'}
              </>
            ) : (
              <>
                <Database className="h-4 w-4 mr-2" />
                {provisioningMode === 'new' ? 'Provision New Database' : 'Configure Existing Database'}
              </>
            )}
          </Button>
        </div>
      )}

      {/* Requirements Notice */}
      {provisioningMode === 'existing' && (
        <Alert>
          <AlertCircle className="h-4 w-4" />
          <AlertDescription>
            <strong>Required:</strong> All PostgreSQL connection fields must be filled and connection test must pass before proceeding.
          </AlertDescription>
        </Alert>
      )}
    </div>
  );
}