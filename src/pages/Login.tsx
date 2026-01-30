
import { useState, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle, CardFooter } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useNavigate, useLocation } from 'react-router-dom';
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Lock, User, Server, AlertCircle } from 'lucide-react';
import { supabase } from '@/lib/supabase';
import { Alert, AlertDescription } from "@/components/ui/alert";

const Login = () => {
    const navigate = useNavigate();
    const [adminEmail, setAdminEmail] = useState('');
    const [adminPass, setAdminPass] = useState('');
    const [userEmail, setUserEmail] = useState('');
    const [userPass, setUserPass] = useState('');
    const [loading, setLoading] = useState(false);
    const [isSignUp, setIsSignUp] = useState(false);

    // Network Config State
    const [ips, setIps] = useState({
        coordinator: localStorage.getItem('baan_coordinator_url') || 'http://localhost:3001',
        nodeA: localStorage.getItem('baan_node_a_url') || 'http://localhost:4001',
        nodeB: localStorage.getItem('baan_node_b_url') || 'http://localhost:4002',
        nodeC: localStorage.getItem('baan_node_c_url') || 'http://localhost:4003',
    });

    const [isSupabaseConfigured, setIsSupabaseConfigured] = useState(false);

    useEffect(() => {
        const url = import.meta.env.VITE_SUPABASE_URL;
        // Check if URL exists and is NOT the placeholder in the code OR the example placeholder
        // Note: import.meta.env.VITE_SUPABASE_URL might be undefined if not in .env and not in lib
        if (url && !url.includes('YOUR_PROJECT_ID') && !url.includes('YOUR_SUPABASE')) {
            setIsSupabaseConfigured(true);
        }
    }, []);

    const handleAdminLogin = async (e: React.FormEvent) => {
        e.preventDefault();
        setLoading(true);

        if (isSupabaseConfigured) {
            const { error } = await supabase.auth.signInWithPassword({
                email: adminEmail,
                password: adminPass,
            });

            if (error) {
                alert('Login Failed: ' + error.message);
            } else {
                // Check user role from profiles table
                const { data: { user } } = await supabase.auth.getUser();
                if (user) {
                    // Automatically make akshar5948@gmail.com an admin
                    const isAdmin = user.email === 'akshar5948@gmail.com' || user.email?.includes('admin');
                    
                    // Create or update profile with appropriate role
                    const { error: upsertError } = await supabase
                        .from('profiles')
                        .upsert({
                            id: user.id,
                            username: user.email,
                            role: isAdmin ? 'admin' : 'user'
                        });
                    
                    if (upsertError) {
                        console.error('Error creating profile:', upsertError);
                    }
                    
                    if (isAdmin) {
                        navigate('/admin');
                    } else {
                        alert('Access Denied: Not an admin account');
                        await supabase.auth.signOut();
                    }
                } else {
                    alert('Access Denied: Not an admin account');
                    await supabase.auth.signOut();
                }
            }
        } else {
            // Fallback Mock
            if (adminPass === 'admin') {
                navigate('/admin');
            } else {
                alert('Invalid Password (try: admin)');
            }
        }
        setLoading(false);
    };

    const handleSignUp = async (e: React.FormEvent) => {
        e.preventDefault();
        setLoading(true);
        if (!userPass) {
            alert('Password required');
            setLoading(false);
            return;
        }
        const { error } = await supabase.auth.signUp({
            email: userEmail,
            password: userPass,
        });

        if (error) {
            alert('Sign Up Failed: ' + error.message);
        } else {
            alert('Account created! You can now log in.');
            setIsSignUp(false);
        }
        setLoading(false);
    };

    const handleUserLogin = async (e: React.FormEvent) => {
        e.preventDefault();
        setLoading(true);

        if (isSupabaseConfigured) {
            // If user provided email/pass, try login
            if (userPass) {
                const { error } = await supabase.auth.signInWithPassword({
                    email: userEmail,
                    password: userPass,
                });
                if (error) {
                    alert('Login Failed: ' + error.message);
                    setLoading(false);
                    return;
                }
            }
            // If just browsing locally, allow it? 
            // Logic: if Supabase is on, we expect real login.
            navigate('/browse');
        } else {
            // Fallback Mock
            if (userEmail) {
                navigate('/browse');
            }
        }
        setLoading(false);
    };

    const saveNetworkConfig = () => {
        localStorage.setItem('baan_coordinator_url', ips.coordinator);
        localStorage.setItem('baan_node_a_url', ips.nodeA);
        localStorage.setItem('baan_node_b_url', ips.nodeB);
        localStorage.setItem('baan_node_c_url', ips.nodeC);
        alert('Network Configuration Saved!');
        window.location.reload();
    }

    return (
        <div className="min-h-screen flex items-center justify-center bg-background p-4 relative overflow-hidden">
            <div className="fixed inset-0 grid-pattern opacity-10 pointer-events-none" />
            <div className="w-full max-w-md z-10 space-y-8">

                <div className="text-center space-y-2">
                    <h1 className="text-4xl font-black tracking-tighter text-primary">BAAN</h1>
                    <p className="text-muted-foreground">Distributed Video Storage System</p>
                </div>

                {!isSupabaseConfigured && (
                    <Alert variant="destructive" className="bg-orange-500/10 text-orange-600 border-orange-200">
                        <AlertCircle className="h-4 w-4" />
                        <AlertDescription>
                            Supabase keys missing. Using offline mock mode.<br />
                            (Check <code>.env</code> file to enable real auth)
                        </AlertDescription>
                    </Alert>
                )}

                <Tabs defaultValue="user" className="w-full">
                    <TabsList className="grid w-full grid-cols-3">
                        <TabsTrigger value="user">User</TabsTrigger>
                        <TabsTrigger value="admin">Admin</TabsTrigger>
                        <TabsTrigger value="config">Network</TabsTrigger>
                    </TabsList>

                    <TabsContent value="user">
                        <Card>
                            <CardHeader>
                                <CardTitle>{isSignUp ? "Create Account" : "User Access"}</CardTitle>
                                <CardDescription>
                                    {isSupabaseConfigured ? (isSignUp ? "Sign up to start watching" : "Login with your account") : "Enter username to browse"}
                                </CardDescription>
                            </CardHeader>
                            <form onSubmit={isSignUp ? handleSignUp : handleUserLogin}>
                                <CardContent className="space-y-4">
                                    <div className="space-y-2">
                                        <Label htmlFor="user-email">Email / Username</Label>
                                        <div className="relative">
                                            <User className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
                                            <Input
                                                id="user-email"
                                                placeholder={isSupabaseConfigured ? "user@example.com" : "user1"}
                                                className="pl-9"
                                                value={userEmail}
                                                onChange={(e) => setUserEmail(e.target.value)}
                                                required
                                            />
                                        </div>
                                    </div>
                                    {isSupabaseConfigured && (
                                        <div className="space-y-2">
                                            <Label htmlFor="user-pass">Password</Label>
                                            <div className="relative">
                                                <Lock className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
                                                <Input
                                                    id="user-pass"
                                                    type="password"
                                                    placeholder="•••••"
                                                    className="pl-9"
                                                    value={userPass}
                                                    onChange={(e) => setUserPass(e.target.value)}
                                                    required
                                                />
                                            </div>
                                        </div>
                                    )}
                                </CardContent>
                                <CardFooter className="flex flex-col gap-2">
                                    <Button type="submit" className="w-full" disabled={loading}>
                                        {loading ? "Processing..." : (isSignUp ? "Sign Up" : "Enter BAAN")}
                                    </Button>
                                    <Button
                                        type="button"
                                        variant="ghost"
                                        className="w-full text-xs text-muted-foreground"
                                        onClick={() => setIsSignUp(!isSignUp)}
                                    >
                                        {isSignUp ? "Already have an account? Login" : "Don't have an account? Sign Up"}
                                    </Button>
                                </CardFooter>
                            </form>
                        </Card>
                    </TabsContent>

                    <TabsContent value="admin">
                        <Card>
                            <CardHeader>
                                <CardTitle>Admin Access</CardTitle>
                                <CardDescription>Secure login for administrators.</CardDescription>
                            </CardHeader>
                            <form onSubmit={handleAdminLogin}>
                                <CardContent className="space-y-4">
                                    <div className="space-y-2">
                                        <Label htmlFor="admin-email">Email</Label>
                                        <div className="relative">
                                            <User className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
                                            <Input
                                                id="admin-email"
                                                placeholder={isSupabaseConfigured ? "admin@baan.com" : "admin (mock)"}
                                                className="pl-9"
                                                value={adminEmail}
                                                onChange={(e) => setAdminEmail(e.target.value)}
                                            />
                                        </div>
                                    </div>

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
                                            />
                                        </div>
                                    </div>
                                </CardContent>
                                <CardFooter className="flex flex-col gap-2">
                                    <Button type="submit" variant="destructive" className="w-full" disabled={loading}>
                                        {loading ? "Authenticating..." : "Access Dashboard"}
                                    </Button>
                                    <Button
                                        type="button"
                                        variant="outline"
                                        className="w-full text-xs"
                                        onClick={async () => {
                                            if (!adminEmail || !adminPass) {
                                                alert('Please enter email and password');
                                                return;
                                            }
                                            setLoading(true);
                                            const { error } = await supabase.auth.signUp({
                                                email: adminEmail,
                                                password: adminPass,
                                            });
                                            if (error) {
                                                alert('Registration failed: ' + error.message);
                                            } else {
                                                alert('Admin account created! You can now log in.');
                                            }
                                            setLoading(false);
                                        }}
                                    >
                                        Register Admin Account
                                    </Button>
                                </CardFooter>
                            </form>
                        </Card>
                    </TabsContent>

                    <TabsContent value="config">
                        <Card>
                            <CardHeader>
                                <CardTitle>Network Config</CardTitle>
                                <CardDescription>Configure IPs for Distributed Nodes (Multi-PC Setup).</CardDescription>
                            </CardHeader>
                            <CardContent className="space-y-4">
                                <div className="space-y-2">
                                    <Label>Coordinator URL</Label>
                                    <Input value={ips.coordinator} onChange={(e) => setIps({ ...ips, coordinator: e.target.value })} />
                                </div>
                                <div className="space-y-2">
                                    <Label>Node A URL</Label>
                                    <Input value={ips.nodeA} onChange={(e) => setIps({ ...ips, nodeA: e.target.value })} />
                                </div>
                                <div className="space-y-2">
                                    <Label>Node B URL</Label>
                                    <Input value={ips.nodeB} onChange={(e) => setIps({ ...ips, nodeB: e.target.value })} />
                                </div>
                                <div className="space-y-2">
                                    <Label>Node C URL</Label>
                                    <Input value={ips.nodeC} onChange={(e) => setIps({ ...ips, nodeC: e.target.value })} />
                                </div>
                            </CardContent>
                            <CardFooter>
                                <Button onClick={saveNetworkConfig} className="w-full" variant="outline">
                                    <Server className="mr-2 h-4 w-4" />
                                    Save Configuration
                                </Button>
                            </CardFooter>
                        </Card>
                    </TabsContent>

                </Tabs>
            </div>
        </div>
    );
};

export default Login;
