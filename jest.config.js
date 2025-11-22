module.exports = {
  preset: 'react-native',
  transformIgnorePatterns: [
    'node_modules/(?!(react-native|@react-native|react-native-image-picker|react-native-fs|@react-native-community)/)',
  ],
  setupFiles: ['./jest.setup.js'],
};
