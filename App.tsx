import React, { useState } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  Image,
  ActivityIndicator,
  Modal,
  Alert,
  StatusBar,
  FlatList,
  Dimensions,
} from 'react-native';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
import { launchImageLibrary, Asset } from 'react-native-image-picker';
import { styles } from './styles';
import { uploadImage } from './services/api';
import { requestStoragePermission, saveImageToGallery } from './utils/imageUtils';

const { width } = Dimensions.get('window');

const App = () => {
  const [selectedImages, setSelectedImages] = useState<Asset[]>([]);
  const [processedImages, setProcessedImages] = useState<string[]>([]);
  const [currentImageIndex, setCurrentImageIndex] = useState(0);
  const [isLoading, setIsLoading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);

  const handleSelectImage = async () => {
    const hasPermission = await requestStoragePermission();
    if (!hasPermission) {
      Alert.alert('Permission Denied', 'We need storage permission to access your images.');
      return;
    }

    const result = await launchImageLibrary({
      mediaType: 'photo',
      selectionLimit: 0, // 0 means unlimited
      quality: 0.8,
    });

    if (result.didCancel) return;
    if (result.errorCode) {
      Alert.alert('Error', result.errorMessage);
      return;
    }

    if (result.assets && result.assets.length > 0) {
      setSelectedImages(result.assets);
      setProcessedImages([]); // Reset processed images when new one is selected
      setCurrentImageIndex(0);
    }
  };

  const handleUpload = async () => {
    if (selectedImages.length === 0) return;

    setIsLoading(true);
    try {
      // Filter out assets without uri
      const validImages = selectedImages.filter(img => img.uri && img.uri.length > 0).map(img => ({
        uri: img.uri!,
        type: img.type,
        fileName: img.fileName
      }));

      if (validImages.length === 0) return;

      const response = await uploadImage(validImages);

      setProcessedImages(response.extractedImages);
      setCurrentImageIndex(0);
    } catch (error) {
      Alert.alert('Upload Failed', (error as Error).message);
    } finally {
      setIsLoading(false);
    }
  };

  const handleDownloadCurrent = async () => {
    if (processedImages.length === 0) return;

    try {
      const currentImage = processedImages[currentImageIndex];
      const path = await saveImageToGallery(currentImage);
      if (path) {
        Alert.alert('Success', `Image saved to ${path}`);
      } else {
        Alert.alert('Error', 'Failed to save image');
      }
    } catch (error) {
      Alert.alert('Error', 'Failed to save image: ' + (error as Error).message);
    }
  };

  const handleDownloadAll = async () => {
    if (processedImages.length === 0) return;

    try {
      let successCount = 0;
      for (const image of processedImages) {
        const path = await saveImageToGallery(image);
        if (path) successCount++;
      }
      Alert.alert('Success', `Saved ${successCount} of ${processedImages.length} images`);
    } catch (error) {
      Alert.alert('Error', 'Failed to save images: ' + (error as Error).message);
    }
  };

  const handleClosePreview = () => {
    setProcessedImages([]);
    setCurrentImageIndex(0);
  };

  return (
    <SafeAreaProvider>
      <SafeAreaView style={styles.container}>
        <StatusBar barStyle="dark-content" />

        <Text style={styles.title}>Image Uploader</Text>

        <TouchableOpacity style={styles.imageContainer} onPress={handleSelectImage}>
          {selectedImages.length > 0 ? (
            <View style={{ alignItems: 'center' }}>
              <Image
                source={{ uri: selectedImages[0].uri }}
                style={styles.previewImage}
              />
              {selectedImages.length > 1 && (
                <View style={{
                  position: 'absolute',
                  bottom: 10,
                  backgroundColor: 'rgba(0,0,0,0.6)',
                  paddingHorizontal: 10,
                  paddingVertical: 5,
                  borderRadius: 15
                }}>
                  <Text style={{ color: '#fff', fontWeight: 'bold' }}>
                    +{selectedImages.length - 1} more
                  </Text>
                </View>
              )}
            </View>
          ) : (
            <Text style={styles.placeholderText}>Tap to select images</Text>
          )}
        </TouchableOpacity>

        <View style={styles.buttonContainer}>
          <TouchableOpacity
            style={styles.button}
            onPress={handleSelectImage}
          >
            <Text style={styles.buttonText}>
              {selectedImages.length > 0 ? 'Change Selection' : 'Select Images'}
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.button, selectedImages.length === 0 && styles.buttonDisabled]}
            onPress={handleUpload}
            disabled={selectedImages.length === 0 || isLoading}
          >
            <Text style={styles.buttonText}>
              {selectedImages.length > 0
                ? `Upload ${selectedImages.length} Image${selectedImages.length > 1 ? 's' : ''}`
                : 'Upload & Process'}
            </Text>
          </TouchableOpacity>
        </View>

        {isLoading && (
          <View style={styles.loadingOverlay}>
            <ActivityIndicator size="large" color="#fff" />
            <Text style={styles.loadingText}>Processing...</Text>
          </View>
        )}

        <Modal
          visible={processedImages.length > 0}
          transparent={true}
          animationType="slide"
          onRequestClose={handleClosePreview}
        >
          <View style={styles.modalContainer}>
            {processedImages.length > 0 && (
              <>
                <Text style={styles.imageCounter}>
                  {currentImageIndex + 1} of {processedImages.length}
                </Text>

                <FlatList
                  data={processedImages}
                  horizontal
                  pagingEnabled
                  showsHorizontalScrollIndicator={false}
                  onMomentumScrollEnd={(event) => {
                    const index = Math.round(
                      event.nativeEvent.contentOffset.x / width
                    );
                    setCurrentImageIndex(index);
                  }}
                  renderItem={({ item }) => (
                    <Image source={{ uri: item }} style={styles.modalImage} />
                  )}
                  keyExtractor={(item, index) => index.toString()}
                  getItemLayout={(data, index) => ({
                    length: width,
                    offset: width * index,
                    index,
                  })}
                />

                <View style={styles.modalButtons}>
                  <TouchableOpacity
                    style={[styles.modalButton, styles.closeButton]}
                    onPress={handleClosePreview}
                  >
                    <Text style={styles.buttonText}>Close</Text>
                  </TouchableOpacity>

                  <TouchableOpacity
                    style={[styles.modalButton, styles.downloadButton]}
                    onPress={handleDownloadCurrent}
                  >
                    <Text style={styles.buttonText}>Download This</Text>
                  </TouchableOpacity>

                  <TouchableOpacity
                    style={[styles.modalButton, styles.downloadAllButton]}
                    onPress={handleDownloadAll}
                  >
                    <Text style={styles.buttonText}>Download All</Text>
                  </TouchableOpacity>
                </View>
              </>
            )}
          </View>
        </Modal>
      </SafeAreaView>
    </SafeAreaProvider>
  );
};

export default App;
