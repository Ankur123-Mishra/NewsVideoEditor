const {NativeModules} = require('react-native');

const Native = NativeModules.AudioStudio;

function missing() {
  return Promise.reject(
    new Error('Audio tools are unavailable. Rebuild the app and try again.'),
  );
}

const AudioStudio = {
  isAvailable() {
    return !!Native;
  },
  startRecording() {
    return Native ? Native.startRecording() : missing();
  },
  stopRecording() {
    return Native ? Native.stopRecording() : missing();
  },
  pickAudioFile() {
    return Native ? Native.pickAudioFile() : missing();
  },
};

module.exports = AudioStudio;
module.exports.default = AudioStudio;
