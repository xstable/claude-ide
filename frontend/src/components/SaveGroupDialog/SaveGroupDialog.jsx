import React, { useState, useEffect } from 'react';
import Dialog from '@mui/material/Dialog';
import DialogTitle from '@mui/material/DialogTitle';
import DialogContent from '@mui/material/DialogContent';
import DialogActions from '@mui/material/DialogActions';
import Button from '@mui/material/Button';
import TextField from '@mui/material/TextField';
import Typography from '@mui/material/Typography';
import List from '@mui/material/List';
import ListItem from '@mui/material/ListItem';
import ListItemText from '@mui/material/ListItemText';
import Chip from '@mui/material/Chip';
import IconButton from '@mui/material/IconButton';
import Collapse from '@mui/material/Collapse';
import SaveIcon from '@mui/icons-material/Save';
import EditIcon from '@mui/icons-material/Edit';
import CheckIcon from '@mui/icons-material/Check';

const SaveGroupDialog = ({
  open, onClose, onSave, group, instances, isUpdate,
}) => {
  const [groupName, setGroupName] = useState(group?.name || '');
  const [editingIdx, setEditingIdx] = useState(null);
  const [editedPaths, setEditedPaths] = useState({});

  useEffect(() => {
    if (open && group?.name) {
      setGroupName(group.name);
    }
    if (open) {
      setEditingIdx(null);
      setEditedPaths({});
    }
  }, [open, group?.name]);

  const groupInstances = Object.values(instances || {}).filter(
    i => i.groupId === group?.id,
  );

  const savedOnlyItems = (group?.items || []).filter(item => !groupInstances.some(inst => {
    if (inst.type !== item.type) return false;
    if (inst.type === 'claude') return inst.projectId === item.projectId;
    return (inst.projectName || inst.name) === item.name && inst.shell === item.shell;
  }));

  const getItemPath = (item) => item.path || item.cwd || '';

  const handleSave = () => {
    const existingItems = group?.items || [];
    const items = [];

    groupInstances.forEach(inst => {
      if (inst.type === 'terminal') {
        items.push({
          type: 'terminal',
          name: inst.projectName || inst.name,
          shell: inst.shell,
          command: inst.command,
          cwd: inst.cwd,
        });
      } else {
        items.push({
          type: 'claude', projectId: inst.projectId, name: inst.projectName || inst.name, path: inst.cwd,
        });
      }
    });

    existingItems.forEach((item, idx) => {
      const alreadyCovered = items.some(i => {
        if (i.type !== item.type) return false;
        if (i.type === 'claude') return i.projectId === item.projectId;
        return i.name === item.name && i.shell === item.shell;
      });
      if (!alreadyCovered) {
        const savedIdx = savedOnlyItems.indexOf(item);
        const editedPath = savedIdx >= 0 ? editedPaths[savedIdx] : undefined;
        if (editedPath !== undefined && editedPath !== getItemPath(item)) {
          const updated = { ...item };
          if (item.type === 'claude') updated.path = editedPath;
          else updated.cwd = editedPath;
          items.push(updated);
        } else {
          items.push(item);
        }
      }
    });

    const cleanItems = items.map(item => {
      const clean = {};
      for (const [k, v] of Object.entries(item)) {
        if (v != null) clean[k] = v;
      }
      return clean;
    });

    onSave({ id: group?.id, name: groupName, items: cleanItems });
    onClose();
  };

  return (
    <Dialog open={open} onClose={onClose} maxWidth="sm" fullWidth>
      <DialogTitle sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
        <SaveIcon sx={{ color: '#6897BB' }} />
        {isUpdate ? 'Update Group' : 'Save Group'}
      </DialogTitle>
      <DialogContent sx={{
        display: 'flex', flexDirection: 'column', gap: 2, pt: 1,
      }}
      >
        <TextField
          label="Group Name"
          value={groupName}
          onChange={e => setGroupName(e.target.value)}
          size="small"
          fullWidth
          sx={{ mt: 1 }}
        />
        <Typography sx={{ fontSize: '0.8rem', color: '#808080' }}>
          This group contains:
        </Typography>
        <List dense sx={{ bgcolor: '#2B2B2B', borderRadius: 1, border: '1px solid #3C3F41' }}>
          {groupInstances.length === 0 && savedOnlyItems.length === 0 && (
            <ListItem>
              <ListItemText
                primary="No instances"
                primaryTypographyProps={{ fontSize: '0.8rem', color: '#606366' }}
              />
            </ListItem>
          )}
          {groupInstances.map(inst => (
            <ListItem key={inst.id}>
              <Chip
                size="small"
                label={inst.type === 'terminal' ? 'Terminal' : 'Claude'}
                sx={{
                  mr: 1,
                  height: 20,
                  fontSize: '0.65rem',
                  bgcolor: inst.type === 'terminal' ? '#4E5254' : '#21428333',
                  color: inst.type === 'terminal' ? '#808080' : '#6897BB',
                }}
              />
              <ListItemText
                primary={inst.projectName || inst.name || inst.id.slice(0, 8)}
                primaryTypographyProps={{ fontSize: '0.8rem', color: '#A9B7C6' }}
              />
            </ListItem>
          ))}
          {savedOnlyItems.map((item, idx) => (
            <React.Fragment key={`saved-${idx}`}>
              <ListItem
                secondaryAction={(
                  <IconButton
                    size="small"
                    onClick={() => setEditingIdx(editingIdx === idx ? null : idx)}
                    sx={{ color: editingIdx === idx ? '#6897BB' : '#606366' }}
                  >
                    {editingIdx === idx ? <CheckIcon sx={{ fontSize: 16 }} /> : <EditIcon sx={{ fontSize: 16 }} />}
                  </IconButton>
                )}
              >
                <Chip
                  size="small"
                  label={item.type === 'terminal' ? 'Terminal' : 'Claude'}
                  sx={{
                    mr: 1,
                    height: 20,
                    fontSize: '0.65rem',
                    bgcolor: '#3C3F41',
                    color: '#606366',
                  }}
                />
                <ListItemText
                  primary={item.name}
                  secondary="stopped"
                  primaryTypographyProps={{ fontSize: '0.8rem', color: '#606366' }}
                  secondaryTypographyProps={{ fontSize: '0.65rem', color: '#4E5254' }}
                />
              </ListItem>
              <Collapse in={editingIdx === idx} unmountOnExit>
                <ListItem sx={{ pt: 0, pb: 1 }}>
                  <TextField
                    size="small"
                    fullWidth
                    label="Path"
                    value={editedPaths[idx] ?? getItemPath(item)}
                    onChange={e => setEditedPaths(prev => ({ ...prev, [idx]: e.target.value }))}
                    sx={{
                      ml: 4,
                      '& .MuiInputBase-input': { fontSize: '0.75rem', fontFamily: 'monospace' },
                      '& .MuiInputLabel-root': { fontSize: '0.75rem' },
                    }}
                  />
                </ListItem>
              </Collapse>
            </React.Fragment>
          ))}
        </List>
      </DialogContent>
      <DialogActions sx={{ px: 3, pb: 2 }}>
        <Button onClick={onClose} sx={{ color: '#808080' }}>Cancel</Button>
        <Button
          onClick={handleSave}
          disabled={!groupName.trim()}
          variant="contained"
          sx={{ bgcolor: '#579945', '&:hover': { bgcolor: '#68AD55' } }}
        >
          {isUpdate ? 'Update Group' : 'Save Group'}
        </Button>
      </DialogActions>
    </Dialog>
  );
};

export default SaveGroupDialog;
