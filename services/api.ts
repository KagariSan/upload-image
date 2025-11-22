import { Platform } from 'react-native';
import RNFS from 'react-native-fs';
import { unzip } from 'react-native-zip-archive';

// Backend URL - Image separation/processing endpoint
export const API_URL = 'http://WorkLaptop.pihole-lan:8080/separate';

export interface UploadResponse {
    zipFilePath: string;
    extractedImages: string[];
}

export interface ImageFile {
    uri: string;
    type?: string;
    fileName?: string;
}

export const uploadImage = async (images: ImageFile[]): Promise<UploadResponse> => {
    const formData = new FormData();

    images.forEach(image => {
        formData.append('files', {
            uri: Platform.OS === 'android' ? image.uri : image.uri.replace('file://', ''),
            type: image.type || 'image/jpeg',
            name: image.fileName || 'photo.jpg',
        } as any);
    });

    try {
        const response = await fetch(API_URL, {
            method: 'POST',
            headers: {
                'Content-Type': 'multipart/form-data',
            },
            body: formData,
        });

        if (!response.ok) {
            throw new Error(`Upload failed with status ${response.status}`);
        }

        // Download ZIP file
        const zipData = await response.blob();
        const zipPath = `${RNFS.CachesDirectoryPath}/processed_${Date.now()}.zip`;

        // Convert blob to base64 and save
        const reader = new FileReader();
        const base64Promise = new Promise<string>((resolve) => {
            reader.onloadend = () => {
                const base64Data = (reader.result as string).split(',')[1];
                resolve(base64Data);
            };
            reader.readAsDataURL(zipData);
        });

        const base64Data = await base64Promise;
        await RNFS.writeFile(zipPath, base64Data, 'base64');

        // Extract ZIP
        const extractPath = `${RNFS.CachesDirectoryPath}/extracted_${Date.now()}`;
        await unzip(zipPath, extractPath);

        // Get all extracted images
        const extractedFiles = await RNFS.readDir(extractPath);
        const imageFiles = extractedFiles
            .filter(file => /\.(jpg|jpeg|png|gif|webp)$/i.test(file.name))
            .map(file => `file://${file.path}`);

        return {
            zipFilePath: zipPath,
            extractedImages: imageFiles,
        };
    } catch (error) {
        console.error('Upload error:', error);
        throw error;
    }
};
