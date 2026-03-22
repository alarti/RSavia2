import { useState, useEffect, useCallback } from 'react';
import MonacoEditor, { Monaco } from '@monaco-editor/react';
import { useAuthContext } from '~/hooks/AuthContext';
import { useToastContext } from '@librechat/client';
import { SystemRoles } from 'librechat-data-provider';
import { useLocalize } from '~/hooks';

export default function System() {
  const [yamlContent, setYamlContent] = useState<string>('');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const { user } = useAuthContext();
  const { showToast } = useToastContext();
  const localize = useLocalize();

  useEffect(() => {
    if (user?.role !== SystemRoles.ADMIN) return;

    fetch('/api/config/yaml', {
      headers: {
        'Authorization': `Bearer ${localStorage.getItem('token')}`,
      }
    })
      .then(res => res.json())
      .then(data => {
        setYamlContent(data.yaml || '');
        setLoading(false);
      })
      .catch(err => {
        console.error('Failed to fetch config', err);
        showToast({ message: 'Failed to load configuration.', status: 'error' });
        setLoading(false);
      });
  }, [user?.role, showToast]);

  const handleSave = async () => {
    setSaving(true);
    try {
      const res = await fetch('/api/config/yaml', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${localStorage.getItem('token')}`,
        },
        body: JSON.stringify({ yaml: yamlContent }),
      });
      const data = await res.json();
      if (res.ok) {
        showToast({ message: data.message || 'Configuration saved successfully.', status: 'success' });
      } else {
        showToast({ message: data.error || 'Failed to save configuration.', status: 'error' });
      }
    } catch (err) {
      console.error('Failed to save config', err);
      showToast({ message: 'Failed to save configuration.', status: 'error' });
    }
    setSaving(false);
  };

  const handleBeforeMount = useCallback((monaco: Monaco) => {
    monaco.editor.defineTheme('custom-dark', {
      base: 'vs-dark',
      inherit: true,
      rules: [],
      colors: {
        'editor.background': '#1e1e1e',
      },
    });
    monaco.editor.setTheme('custom-dark');
  }, []);

  if (user?.role !== SystemRoles.ADMIN) {
    return <div>Access Denied</div>;
  }

  return (
    <div className="flex h-full flex-col gap-4">
      <div className="flex items-center justify-between">
        <h3 className="text-lg font-medium text-text-primary">System Configuration (librechat.yaml)</h3>
        <button
          onClick={handleSave}
          disabled={loading || saving}
          className="btn btn-primary ml-auto"
        >
          {saving ? 'Saving...' : localize('com_ui_save')}
        </button>
      </div>
      <div className="flex-grow rounded-md border border-border-light overflow-hidden" style={{ minHeight: '400px' }}>
        {loading ? (
          <div className="p-4 text-center">Loading...</div>
        ) : (
          <MonacoEditor
            height="400px"
            language="yaml"
            theme="custom-dark"
            value={yamlContent}
            onChange={(value) => setYamlContent(value || '')}
            beforeMount={handleBeforeMount}
            options={{
              minimap: { enabled: false },
              scrollBeyondLastLine: false,
              wordWrap: 'on',
            }}
          />
        )}
      </div>
    </div>
  );
}
