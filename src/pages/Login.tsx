import { useState } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle, CardFooter } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useNavigate } from 'react-router-dom';
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Lock, User, Server, Database, Cpu } from 'lucide-react';

const Login = () => {
    const navigate = useNavigate();

    // Admin
    const [adminPass, setAdminPass] = useState('');

    // User
    const [userName, setUserName] = useState('');

    // Network Config
    const [ips, setIps] = useState({
        coordinator: localStorage.getItem('baan_coordinator_url') || 'http://localhost:3001',
        nodeA: localStorage.getItem('baan_node_a_url') || 'http://localhost:4001',
        nodeB: localStorage.getItem('baan_node_b_url') || 'http://localhost:4002',
        nodeC: localStorage.getItem('baan_node_c_url') || 'http://localhost:4003',
    });

    const handleAdminLogin = (e: React.FormEvent) => {
        e.preventDefault();
        if (adminPass === 'admin') {
            navigate('/admin');
        } else {
            alert('Wrong password. Use: admin');
        }
    };

    const handleUserLogin = (e: React.FormEvent) => {
        e.preventDefault();
        if (userName.trim()) {
            navigate('/watch');
        } else {
            alert('Please enter a username');
        }
    };

    const saveNetworkConfig = () => {
        localStorage.setItem('baan_coordinator_url', ips.coordinator);
        localStorage.setItem('baan_node_a_url', ips.nodeA);
        localStorage.setItem('baan_node_b_url', ips.nodeB);
        localStorage.setItem('baan_node_c_url', ips.nodeC);
        alert('Network config saved! Reloading...');
        window.location.reload();
    };

    return (
        <div className="min-h-screen flex items-center justify-center bg-background p-4 relative overflow-hidden">
            <div className="fixed inset-0 grid-pattern opacity-10 pointer-events-none" />

            <div className="w-full max-w-md z-10 space-y-8">
                {/* Header */}
                <div className="text-center space-y-2">
                    <div className="flex items-center justify-center gap-3 mb-2">
                        <Cpu className="h-10 w-10 text-primary" />
                    </div>
                    <h1 className="text-5xl font-black tracking-tighter text-primary">BAAN</h1>
                    <p className="text-muted-foreground text-sm">Distributed Video Storage & Streaming System</p>
                    <div className="flex items-center justify-center gap-4 pt-2">
                        <div className="flex items-center gap-1 text-xs text-green-500">
                            <div className="h-2 w-2 rounded-full bg-green-500 animate-pulse" />
                            Node A
                        </div>
                        <div className="flex items-center gap-1 text-xs text-blue-500">
                            <div className="h-2 w-2 rounded-full bg-blue-500 animate-pulse" />
                            Node B
                        </div>
                        <div className="flex items-center gap-1 text-xs text-purple-500">
                            <div className="h-2 w-2 rounded-full bg-purple-500 animate-pulse" />
                            Node C
                        </div>
                    </div>
                </div>

                {/* Tabs */}
                <Tabs defaultValue="user" className="w-full">
                    <TabsList className="grid w-full grid-cols-3">
                        <TabsTrigger value="user">User</TabsTrigger>
                        <TabsTrigger value="admin">Admin</TabsTrigger>
                        <TabsTrigger value="config">Network</TabsTrigger>
                    </TabsList>

                    {/* User Tab */}
                    <TabsContent value="user">
                        <Card>
                            <CardHeader>
                                <CardTitle className="flex items-center gap-2">
                                    <User className="h-4 w-4" />
                                    User Access
                                </CardTitle>
                                <CardDescription>Enter any username to start browsing videos.</CardDescription>
                            </CardHeader>
                            <form onSubmit={handleUserLogin}>
                                <CardContent className="space-y-4">
                                    <div className="space-y-2">
                                        <Label htmlFor="user-name">Username</Label>
                                        <div className="relative">
                                            <User className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
                                            <Input
                                                id="user-name"
                                                placeholder="e.g. user1, alice, bob"
                                                className="pl-9"
                                                value={userName}
                                                onChange={(e) => setUserName(e.target.value)}
                                                required
                                                autoComplete="off"
                                            />
                                        </div>
                                    </div>
                                </CardContent>
                                <CardFooter>
                                    <Button type="submit" className="w-full">
                                        Enter BAAN
                                    </Button>
                                </CardFooter>
                            </form>
                        </Card>
                    </TabsContent>

                    {/* Admin Tab */}
                    <TabsContent value="admin">
                        <Card>
                            <CardHeader>
                                <CardTitle className="flex items-center gap-2">
                                    <Lock className="h-4 w-4" />
                                    Admin Access
                                </CardTitle>
                                <CardDescription>Enter admin password to manage the system.</CardDescription>
                            </CardHeader>
                            <form onSubmit={handleAdminLogin}>
                                <CardContent className="space-y-4">
                                    <div className="space-y-2">
                                        <Label htmlFor="admin-pass">Password</Label>
                                        <div className="relative">
                                            <Lock className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
                                            <Input
                                                id="admin-pass"
                                                type="password"
                                                placeholder="•••••"
                                                className="pl-9"
                                                value={adminPass}
                                                onChange={(e) => setAdminPass(e.target.value)}
                                                required
                                            />
                                        </div>
                                        <p className="text-xs text-muted-foreground font-mono">
                                            Demo password: <span className="text-primary">admin</span>
                                        </p>
                                    </div>
                                </CardContent>
                                <CardFooter>
                                    <Button type="submit" variant="destructive" className="w-full">
                                        Access Dashboard
                                    </Button>
                                </CardFooter>
                            </form>
                        </Card>
                    </TabsContent>

                    {/* Network Config Tab */}
                    <TabsContent value="config">
                        <Card>
                            <CardHeader>
                                <CardTitle className="flex items-center gap-2">
                                    <Server className="h-4 w-4" />
                                    Network Config
                                </CardTitle>
                                <CardDescription>
                                    Set node URLs for multi-PC distributed setup.
                                </CardDescription>
                            </CardHeader>
                            <CardContent className="space-y-3">
                                <div className="space-y-1">
                                    <Label className="text-xs flex items-center gap-1">
                                        <Database className="h-3 w-3" /> Coordinator URL
                                    </Label>
                                    <Input
                                        value={ips.coordinator}
                                        onChange={(e) => setIps({ ...ips, coordinator: e.target.value })}
                                        className="font-mono text-xs"
                                    />
                                </div>
                                <div className="space-y-1">
                                    <Label className="text-xs text-green-600">Node A URL</Label>
                                    <Input
                                        value={ips.nodeA}
                                        onChange={(e) => setIps({ ...ips, nodeA: e.target.value })}
                                        className="font-mono text-xs"
                                    />
                                </div>
                                <div className="space-y-1">
                                    <Label className="text-xs text-blue-600">Node B URL</Label>
                                    <Input
                                        value={ips.nodeB}
                                        onChange={(e) => setIps({ ...ips, nodeB: e.target.value })}
                                        className="font-mono text-xs"
                                    />
                                </div>
                                <div className="space-y-1">
                                    <Label className="text-xs text-purple-600">Node C URL</Label>
                                    <Input
                                        value={ips.nodeC}
                                        onChange={(e) => setIps({ ...ips, nodeC: e.target.value })}
                                        className="font-mono text-xs"
                                    />
                                </div>
                            </CardContent>
                            <CardFooter>
                                <Button onClick={saveNetworkConfig} className="w-full" variant="outline">
                                    <Server className="mr-2 h-4 w-4" />
                                    Save & Reload
                                </Button>
                            </CardFooter>
                        </Card>
                    </TabsContent>
                </Tabs>

                <p className="text-center text-xs text-muted-foreground">
                    BAAN — Dynamo-Inspired Distributed Storage System
                </p>
            </div>
        </div>
    );
};

export default Login;
