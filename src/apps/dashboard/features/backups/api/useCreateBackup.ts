import { getBackupApi } from '@jellyfin/sdk/lib/utils/api/backup-api';
import { useMutation } from '@tanstack/react-query';

import { useApi } from 'hooks/useApi';
import { queryClient } from 'utils/query/queryClient';

import type { ToridameBackupOptions } from '../components/CreateBackupForm';

import { QUERY_KEY } from './useBackups';

export const useCreateBackup = () => {
    const { api } = useApi();

    return useMutation({
        mutationFn: (backupOptions: ToridameBackupOptions) => (
            getBackupApi(api!).createBackup({
                backupOptionsDto: backupOptions
            })
        ),
        onSuccess: () => {
            void queryClient.invalidateQueries({
                queryKey: [ QUERY_KEY ]
            });
        }
    });
};
