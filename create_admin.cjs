const { createClient } = require('@supabase/supabase-js');

const supabase = createClient(
  'https://flfzdjwxmkrnqxzeyheq.supabase.co',
  'sb_publishable_Ee2D3nxSSycSSQD0mJH5sw_20hUE4fF'
);

async function createAdminAccount() {
  try {
    // Sign up the user
    const { data, error } = await supabase.auth.signUp({
      email: 'akshar5948@gmail.com',
      password: 'admin123'
    });

    if (error) {
      console.log('Signup error:', error.message);
      if (error.message.includes('already registered')) {
        console.log('Account already exists, proceeding to set admin role...');
      } else {
        return;
      }
    } else {
      console.log('Account created successfully!');
    }

    // Wait a bit for the user to be fully created
    await new Promise(resolve => setTimeout(resolve, 3000));

    // Get current user
    const { data: { user } } = await supabase.auth.getUser();
    
    if (user) {
      // Create or update profile with admin role
      const { error: profileError } = await supabase
        .from('profiles')
        .upsert({
          id: user.id,
          username: 'akshar5948@gmail.com',
          role: 'admin'
        });

      if (profileError) {
        console.log('Profile error:', profileError.message);
      } else {
        console.log('Admin account setup complete!');
        console.log('Email: akshar5948@gmail.com');
        console.log('Password: admin123');
        console.log('You can now login as admin');
      }
    } else {
      console.log('No user found');
    }

  } catch (err) {
    console.error('Error:', err.message);
  }
}

createAdminAccount();