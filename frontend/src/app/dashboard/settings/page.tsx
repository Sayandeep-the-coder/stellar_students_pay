'use client';

import React from 'react';
import { 
  Settings, 
  Bell, 
  Lock, 
  Shield, 
  Smartphone, 
  Eye, 
  Globe,
  Trash2,
  ChevronRight
} from 'lucide-react';

export default function SettingsPage() {
  return (
    <div className="max-w-4xl mx-auto space-y-8 pb-12">
      <div>
        <h2 className="text-3xl font-black mb-2 flex items-center gap-3">
          <Settings className="text-primary w-8 h-8" />
          Settings
        </h2>
        <p className="text-white/40 text-sm">Manage your account, security, and preferences.</p>
      </div>

      <div className="grid grid-cols-1 gap-6">
        <SettingsGroup title="Security">
          <SettingsItem icon={Lock} title="Change App Password" description="Update your login credentials" />
          <SettingsItem icon={Shield} title="Change Wallet PIN" description="Reset your 6-digit transaction PIN" />
          <SettingsItem icon={Smartphone} title="Two-Factor Authentication" description="Add an extra layer of security" toggle />
        </SettingsGroup>

        <SettingsGroup title="Preferences">
          <SettingsItem icon={Bell} title="Notifications" description="Manage your alerts and pushes" toggle defaultChecked />
          <SettingsItem icon={Eye} title="Privacy Mode" description="Hide your balance on the dashboard" toggle />
          <SettingsItem icon={Globe} title="Language" description="Select your preferred language" value="English" />
        </SettingsGroup>

        <SettingsGroup title="Danger Zone" variant="danger">
          <SettingsItem icon={Trash2} title="Delete Account" description="Permanently remove your data and wallet" variant="danger" />
        </SettingsGroup>
      </div>
    </div>
  );
}

function SettingsGroup({ title, children, variant }: any) {
  return (
    <div className="space-y-4">
      <h3 className={`text-xs font-black uppercase tracking-widest ${variant === 'danger' ? 'text-error' : 'text-white/20'}`}>{title}</h3>
      <div className="glass-card overflow-hidden divide-y divide-white/5">
        {children}
      </div>
    </div>
  );
}

function SettingsItem({ icon: Icon, title, description, toggle, defaultChecked, value, variant }: any) {
  return (
    <div className="flex items-center justify-between p-6 hover:bg-white/2 transition-colors cursor-pointer group">
      <div className="flex items-center gap-4">
        <div className={`w-10 h-10 rounded-xl bg-white/5 flex items-center justify-center ${variant === 'danger' ? 'text-error' : 'text-white/20 group-hover:text-primary transition-colors'}`}>
          <Icon className="w-5 h-5" />
        </div>
        <div>
          <div className={`font-bold ${variant === 'danger' ? 'text-error' : 'text-white'}`}>{title}</div>
          <div className="text-xs text-white/40">{description}</div>
        </div>
      </div>
      
      <div className="flex items-center gap-4">
        {value && <span className="text-sm font-bold text-white/40">{value}</span>}
        {toggle ? (
          <div className={`w-10 h-5 rounded-full relative transition-colors ${defaultChecked ? 'bg-primary' : 'bg-white/10'}`}>
            <div className={`absolute top-1 w-3 h-3 rounded-full bg-background transition-all ${defaultChecked ? 'right-1' : 'left-1'}`} />
          </div>
        ) : (
          <ChevronRight className="w-5 h-5 text-white/20" />
        )}
      </div>
    </div>
  );
}
