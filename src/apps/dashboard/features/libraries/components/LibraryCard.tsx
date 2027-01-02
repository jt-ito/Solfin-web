import React, { useCallback, useMemo, useRef, useState } from 'react';
import type { VirtualFolderInfo } from '@jellyfin/sdk/lib/generated-client/models/virtual-folder-info';
import getCollectionTypeOptions from '../utils/collectionTypeOptions';
import globalize from 'lib/globalize';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Card from '@mui/material/Card';
import CardContent from '@mui/material/CardContent';
import Chip from '@mui/material/Chip';
import Icon from '@mui/material/Icon';
import IconButton from '@mui/material/IconButton';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';
import MoreVertIcon from '@mui/icons-material/MoreVert';
import { getLibraryIcon } from 'utils/image';
import MediaLibraryEditor from 'components/mediaLibraryEditor/mediaLibraryEditor';
import Menu from '@mui/material/Menu';
import MenuItem from '@mui/material/MenuItem';
import ListItemIcon from '@mui/material/ListItemIcon';
import Folder from '@mui/icons-material/Folder';
import ImageIcon from '@mui/icons-material/Image';
import EditIcon from '@mui/icons-material/Edit';
import RefreshIcon from '@mui/icons-material/Refresh';
import DeleteIcon from '@mui/icons-material/Delete';
import ListItemText from '@mui/material/ListItemText';
import imageeditor from 'components/imageeditor/imageeditor';
import { ServerConnections } from 'lib/jellyfin-apiclient';
import InputDialog from 'components/InputDialog';
import { useRenameVirtualFolder } from '../api/useRenameVirtualFolder';
import RefreshDialog from 'components/refreshdialog/refreshdialog';
import ConfirmDialog from 'components/ConfirmDialog';
import { useRemoveVirtualFolder } from '../api/useRemoveVirtualFolder';
import { getImageApi } from '@jellyfin/sdk/lib/utils/api/image-api';
import { useApi } from 'hooks/useApi';
import { ImageType } from '@jellyfin/sdk/lib/generated-client/models/image-type';
import dom from 'utils/dom';
import { invalidateVirtualFolders } from '../api/invalidateVirtualFolders';

type LibraryCardProps = {
    virtualFolder: VirtualFolderInfo;
};

const LibraryCard = ({ virtualFolder }: LibraryCardProps) => {
    const { api, user } = useApi();
    const actionRef = useRef<HTMLButtonElement | null>(null);
    const [ anchorEl, setAnchorEl ] = useState<HTMLElement | null>(null);
    const [ isMenuOpen, setIsMenuOpen ] = useState(false);
    const [ isRenameLibraryDialogOpen, setIsRenameLibraryDialogOpen ] = useState(false);
    const [ isConfirmDeleteDialogOpen, setIsConfirmDeleteDialogOpen ] = useState(false);
    const renameVirtualFolder = useRenameVirtualFolder();
    const removeVirtualFolder = useRemoveVirtualFolder();

    const imageUrl = useMemo(() => {
        if (virtualFolder.PrimaryImageItemId && virtualFolder.ItemId && api) {
            const dpr = window?.devicePixelRatio || 1;
            return getImageApi(api)
                .getItemImageUrlById(virtualFolder.ItemId, ImageType.Primary, {
                    maxWidth: Math.round(dom.getScreenWidth() * dpr * 0.40)
                });
        }
    }, [ api, virtualFolder ]);

    const typeName = getCollectionTypeOptions().filter(function (t) {
        return t.value == virtualFolder.CollectionType;
    })[0]?.name || globalize.translate('Other');

    const openRenameDialog = useCallback(() => {
        setAnchorEl(null);
        setIsMenuOpen(false);
        setIsRenameLibraryDialogOpen(true);
    }, []);

    const hideRenameLibraryDialog = useCallback(() => {
        setIsRenameLibraryDialogOpen(false);
    }, []);

    const onMenuClose = useCallback(() => {
        setAnchorEl(null);
        setIsMenuOpen(false);
    }, []);

    const onActionClick = useCallback(() => {
        setAnchorEl(actionRef.current);
        setIsMenuOpen(true);
    }, []);

    const onActionButtonClick = useCallback((e: React.MouseEvent<HTMLButtonElement>) => {
        e.stopPropagation();
        onActionClick();
    }, [ onActionClick ]);

    const renameLibrary = useCallback((newName: string) => {
        if (virtualFolder.Name) {
            renameVirtualFolder.mutate({
                refreshLibrary: true,
                newName: newName,
                name: virtualFolder.Name
            }, {
                onSettled: () => {
                    hideRenameLibraryDialog();
                }
            });
        }
    }, [ renameVirtualFolder, virtualFolder, hideRenameLibraryDialog ]);

    const showRefreshDialog = useCallback(() => {
        setAnchorEl(null);
        setIsMenuOpen(false);

        void new RefreshDialog({
            itemIds: [ virtualFolder.ItemId ],
            serverId: ServerConnections.currentApiClient()?.serverId(),
            mode: 'scan'
        }).show();
    }, [ virtualFolder ]);

    const showMediaLibraryEditor = useCallback(() => {
        setAnchorEl(null);
        setIsMenuOpen(false);

        const mediaLibraryEditor = new MediaLibraryEditor({
            library: virtualFolder,
            refresh: true
        }) as Promise<boolean>;

        void mediaLibraryEditor.then((hasChanges: boolean) => {
            if (hasChanges) invalidateVirtualFolders(user, virtualFolder);
        });
    }, [ user, virtualFolder ]);

    const showImageEditor = useCallback(() => {
        setAnchorEl(null);
        setIsMenuOpen(false);

        void imageeditor.show({
            itemId: virtualFolder.ItemId,
            serverId: ServerConnections.currentApiClient()?.serverId()
        }).then(() => {
            invalidateVirtualFolders(user);
        }).catch(() => {
            /* pop up closed */
        });
    }, [ user, virtualFolder ]);

    const showDeleteLibraryDialog = useCallback(() => {
        setAnchorEl(null);
        setIsMenuOpen(false);
        setIsConfirmDeleteDialogOpen(true);
    }, []);

    const onCancelDeleteLibrary = useCallback(() => {
        setIsConfirmDeleteDialogOpen(false);
    }, []);

    const onConfirmDeleteLibrary = useCallback(() => {
        if (virtualFolder.Name) {
            removeVirtualFolder.mutate({
                name: virtualFolder.Name,
                refreshLibrary: true
            }, {
                onSettled: () => {
                    setIsConfirmDeleteDialogOpen(false);
                }
            });
        }
    }, [ virtualFolder, removeVirtualFolder ]);

    const locations = virtualFolder.Locations || [];
    const visibleLocations = locations.slice(0, 2);
    const extraLocationCount = Math.max(0, locations.length - visibleLocations.length);

    return (
        <>
            <InputDialog
                title={globalize.translate('ButtonRename')}
                open={isRenameLibraryDialogOpen}
                onClose={hideRenameLibraryDialog}
                label={globalize.translate('LabelNewName')}
                helperText={globalize.translate('MessageRenameMediaFolder')}
                initialText={virtualFolder.Name || ''}
                confirmButtonText={globalize.translate('ButtonRename')}
                onConfirm={renameLibrary}
            />

            <ConfirmDialog
                open={isConfirmDeleteDialogOpen}
                title={globalize.translate('HeaderRemoveMediaFolder')}
                text={
                    globalize.translate('MessageAreYouSureYouWishToRemoveMediaFolder') + '\n\n'
                    + globalize.translate('MessageTheFollowingLocationWillBeRemovedFromLibrary') + '\n\n'
                    + virtualFolder.Locations?.join('\n')
                }
                confirmButtonText={globalize.translate('Delete')}
                confirmButtonColor='error'
                onConfirm={onConfirmDeleteLibrary}
                onCancel={onCancelDeleteLibrary}
            />

            <Card
                sx={{
                    height: '100%',
                    display: 'flex',
                    flexDirection: 'column',
                    borderRadius: '18px',
                    backgroundColor: 'rgba(19, 19, 24, 0.92)',
                    border: '1px solid rgba(255, 255, 255, 0.08)',
                    overflow: 'hidden',
                    transition: 'transform 0.18s ease, border-color 0.18s ease, box-shadow 0.18s ease',
                    '&:hover': {
                        transform: 'translateY(-3px)',
                        borderColor: 'rgba(180, 165, 248, 0.45)',
                        boxShadow: '0 14px 32px rgba(0, 0, 0, 0.45)'
                    }
                }}
            >
                <Box
                    onClick={showMediaLibraryEditor}
                    sx={{
                        position: 'relative',
                        height: 140,
                        cursor: 'pointer',
                        background: imageUrl ?
                            `url("${imageUrl}") center / cover no-repeat` :
                            'radial-gradient(circle at 30% 25%, rgba(180, 165, 248, 0.2), rgba(20, 20, 26, 0.95) 75%)',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center'
                    }}
                >
                    <Box
                        sx={{
                            position: 'absolute',
                            inset: 0,
                            background: 'linear-gradient(to bottom, rgba(11, 11, 13, 0.15) 0%, rgba(19, 19, 24, 0.96) 100%)'
                        }}
                    />
                    {!imageUrl && (
                        <Icon sx={{ fontSize: 54, color: 'var(--nb-primary, #b4a5f8)', position: 'relative', zIndex: 1 }}>
                            {getLibraryIcon(virtualFolder.CollectionType)}
                        </Icon>
                    )}
                    <Chip
                        size='small'
                        label={typeName}
                        sx={{
                            position: 'absolute',
                            top: 10,
                            left: 10,
                            zIndex: 2,
                            bgcolor: 'rgba(15, 15, 20, 0.78)',
                            backdropFilter: 'blur(10px)',
                            color: '#f4f4f7',
                            border: '1px solid rgba(255, 255, 255, 0.12)',
                            fontSize: '0.72rem',
                            fontWeight: 600
                        }}
                    />
                    <IconButton
                        ref={actionRef}
                        size='small'
                        onClick={onActionButtonClick}
                        aria-label='Library options'
                        sx={{
                            position: 'absolute',
                            top: 8,
                            right: 8,
                            zIndex: 2,
                            bgcolor: 'rgba(15, 15, 20, 0.72)',
                            backdropFilter: 'blur(10px)',
                            border: '1px solid rgba(255, 255, 255, 0.12)',
                            color: '#f4f4f7',
                            '&:hover': {
                                bgcolor: 'rgba(180, 165, 248, 0.25)'
                            }
                        }}
                    >
                        <MoreVertIcon fontSize='small' />
                    </IconButton>
                </Box>

                <CardContent
                    sx={{
                        flex: 1,
                        display: 'flex',
                        flexDirection: 'column',
                        justifyContent: 'space-between',
                        gap: 1.5,
                        p: 2,
                        '&:last-child': { pb: 2 }
                    }}
                >
                    <Box>
                        <Typography
                            variant='h6'
                            onClick={showMediaLibraryEditor}
                            sx={{
                                fontSize: '1.05rem',
                                fontWeight: 700,
                                color: '#f6f6fa',
                                cursor: 'pointer',
                                whiteSpace: 'nowrap',
                                overflow: 'hidden',
                                textOverflow: 'ellipsis'
                            }}
                        >
                            {virtualFolder.Name || ''}
                        </Typography>

                        <Stack spacing={0.5} sx={{ mt: 1 }}>
                            {visibleLocations.length > 0 ? (
                                visibleLocations.map((loc) => (
                                    <Box
                                        key={loc}
                                        title={loc}
                                        sx={{
                                            display: 'flex',
                                            alignItems: 'center',
                                            justifyContent: 'center',
                                            gap: 0.6,
                                            px: 1,
                                            py: 0.4,
                                            borderRadius: '8px',
                                            bgcolor: 'rgba(255, 255, 255, 0.04)',
                                            border: '1px solid rgba(255, 255, 255, 0.06)',
                                            minWidth: 0
                                        }}
                                    >
                                        <Folder sx={{ fontSize: '0.88rem', color: 'var(--nb-primary, #b4a5f8)', flexShrink: 0 }} />
                                        <Typography
                                            variant='caption'
                                            sx={{
                                                color: 'rgba(255, 255, 255, 0.72)',
                                                fontFamily: 'monospace',
                                                whiteSpace: 'nowrap',
                                                overflow: 'hidden',
                                                textOverflow: 'ellipsis'
                                            }}
                                        >
                                            {loc}
                                        </Typography>
                                    </Box>
                                ))
                            ) : (
                                <Typography variant='caption' color='text.secondary'>
                                    No folder paths configured
                                </Typography>
                            )}
                            {extraLocationCount > 0 && (
                                <Typography variant='caption' sx={{ color: 'var(--nb-primary, #b4a5f8)', pl: 0.5 }}>
                                    +{extraLocationCount} more {extraLocationCount === 1 ? 'folder' : 'folders'}
                                </Typography>
                            )}
                        </Stack>
                    </Box>

                    <Stack direction='row' spacing={1}>
                        <Button
                            size='small'
                            variant='outlined'
                            startIcon={<RefreshIcon sx={{ fontSize: '0.95rem !important' }} />}
                            onClick={showRefreshDialog}
                            sx={{
                                flex: 1,
                                justifyContent: 'center',
                                borderRadius: '999px',
                                textTransform: 'none',
                                fontWeight: 600,
                                fontSize: '0.78rem',
                                '& .MuiButton-startIcon': { mr: 0.6, ml: 0 }
                            }}
                        >
                            Scan
                        </Button>
                        <Button
                            size='small'
                            variant='contained'
                            startIcon={<Folder sx={{ fontSize: '0.95rem !important' }} />}
                            onClick={showMediaLibraryEditor}
                            sx={{
                                flex: 1,
                                justifyContent: 'center',
                                borderRadius: '999px',
                                textTransform: 'none',
                                fontWeight: 600,
                                fontSize: '0.78rem',
                                '& .MuiButton-startIcon': { mr: 0.6, ml: 0 }
                            }}
                        >
                            Manage
                        </Button>
                    </Stack>
                </CardContent>
            </Card>
            <Menu
                anchorEl={anchorEl}
                open={isMenuOpen}
                onClose={onMenuClose}
            >
                <MenuItem onClick={showImageEditor}>
                    <ListItemIcon>
                        <ImageIcon />
                    </ListItemIcon>
                    <ListItemText>{globalize.translate('EditImages')}</ListItemText>
                </MenuItem>
                <MenuItem onClick={showMediaLibraryEditor}>
                    <ListItemIcon>
                        <Folder />
                    </ListItemIcon>
                    <ListItemText>{globalize.translate('ManageLibrary')}</ListItemText>
                </MenuItem>
                <MenuItem onClick={openRenameDialog}>
                    <ListItemIcon>
                        <EditIcon />
                    </ListItemIcon>
                    <ListItemText>{globalize.translate('ButtonRename')}</ListItemText>
                </MenuItem>
                <MenuItem onClick={showRefreshDialog}>
                    <ListItemIcon>
                        <RefreshIcon />
                    </ListItemIcon>
                    <ListItemText>{globalize.translate('ScanLibrary')}</ListItemText>
                </MenuItem>
                <MenuItem onClick={showDeleteLibraryDialog}>
                    <ListItemIcon>
                        <DeleteIcon />
                    </ListItemIcon>
                    <ListItemText>{globalize.translate('ButtonRemove')}</ListItemText>
                </MenuItem>
            </Menu>
        </>
    );
};

export default LibraryCard;
