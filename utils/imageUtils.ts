import { PermissionsAndroid, Platform, Alert } from 'react-native';
import RNFS from 'react-native-fs';

export const requestCameraPermission = async () => {
    if (Platform.OS === 'android') {
        try {
            const granted = await PermissionsAndroid.request(
                PermissionsAndroid.PERMISSIONS.CAMERA,
                {
                    title: 'Camera Permission',
                    message: 'App needs camera permission to take pictures.',
                    buttonNeutral: 'Ask Me Later',
                    buttonNegative: 'Cancel',
                    buttonPositive: 'OK',
                },
            );
            return granted === PermissionsAndroid.RESULTS.GRANTED;
        } catch (err) {
            console.warn(err);
            return false;
        }
    }
    return true;
};

export const requestStoragePermission = async () => {
    if (Platform.OS === 'android') {
        if (Platform.Version >= 33) {
            const granted = await PermissionsAndroid.request(
                PermissionsAndroid.PERMISSIONS.READ_MEDIA_IMAGES,
                {
                    title: 'Storage Permission',
                    message: 'App needs access to your photos to select images.',
                    buttonNeutral: 'Ask Me Later',
                    buttonNegative: 'Cancel',
                    buttonPositive: 'OK',
                },
            );
            return granted === PermissionsAndroid.RESULTS.GRANTED;
        } else {
            const granted = await PermissionsAndroid.request(
                PermissionsAndroid.PERMISSIONS.READ_EXTERNAL_STORAGE,
                {
                    title: 'Storage Permission',
                    message: 'App needs access to your storage to select images.',
                    buttonNeutral: 'Ask Me Later',
                    buttonNegative: 'Cancel',
                    buttonPositive: 'OK',
                },
            );
            return granted === PermissionsAndroid.RESULTS.GRANTED;
        }
    }
    return true;
};

export const saveImageToGallery = async (uri: string): Promise<string | null> => {
    try {
        // For Android, we can use RNFS to copy the file to the Pictures directory
        // Note: On Android 10+ (Scoped Storage), this might need MediaStore API or specific RNFS handling.
        // A simpler approach for this demo is to save to the app's document directory or use a library that handles gallery saving specifically like @react-native-camera-roll/camera-roll if strictly needed in gallery.
        // However, keeping it simple with RNFS to Download folder or Pictures folder if accessible.

        const fileName = `processed_${Date.now()}.jpg`;
        const destPath = `${RNFS.DownloadDirectoryPath}/${fileName}`;

        if (uri.startsWith('http')) {
            const options = {
                fromUrl: uri,
                toFile: destPath,
            };
            const res = await RNFS.downloadFile(options).promise;
            if (res.statusCode === 200) {
                return destPath;
            } else {
                throw new Error('Download failed');
            }
        } else if (uri.startsWith('data:image')) {
            // Handle base64
            const base64Data = uri.split(';base64,').pop();
            if (base64Data) {
                await RNFS.writeFile(destPath, base64Data, 'base64');
                return destPath;
            }
        } else if (uri.startsWith('file://')) {
            // Handle local file path
            const sourcePath = uri.replace('file://', '');
            await RNFS.copyFile(sourcePath, destPath);
            return destPath;
        }

        return null;
    } catch (error) {
        console.error('Save error:', error);
        throw error;
    }
};
