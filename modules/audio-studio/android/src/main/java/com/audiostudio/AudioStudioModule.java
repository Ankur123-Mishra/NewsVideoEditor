package com.audiostudio;

import android.app.Activity;
import android.content.ContentResolver;
import android.content.Intent;
import android.database.Cursor;
import android.media.MediaRecorder;
import android.net.Uri;
import android.os.Build;
import android.provider.OpenableColumns;

import androidx.annotation.Nullable;

import com.facebook.react.bridge.ActivityEventListener;
import com.facebook.react.bridge.Arguments;
import com.facebook.react.bridge.Promise;
import com.facebook.react.bridge.ReactApplicationContext;
import com.facebook.react.bridge.ReactContextBaseJavaModule;
import com.facebook.react.bridge.ReactMethod;
import com.facebook.react.bridge.WritableMap;

import java.io.File;
import java.io.FileOutputStream;
import java.io.InputStream;
import java.io.OutputStream;

public class AudioStudioModule extends ReactContextBaseJavaModule
    implements ActivityEventListener {
  private static final int PICK_AUDIO = 0xA0D10;

  private final ReactApplicationContext reactContext;
  private MediaRecorder recorder;
  private File recordingFile;
  private Promise pickPromise;

  public AudioStudioModule(ReactApplicationContext reactContext) {
    super(reactContext);
    this.reactContext = reactContext;
    reactContext.addActivityEventListener(this);
  }

  @Override
  public String getName() {
    return "AudioStudio";
  }

  @ReactMethod
  public void startRecording(Promise promise) {
    if (recorder != null) {
      promise.reject("E_BUSY", "A recording is already in progress.");
      return;
    }
    try {
      File dir = reactContext.getCacheDir();
      recordingFile = new File(dir, "voice_" + System.currentTimeMillis() + ".m4a");
      MediaRecorder next =
          Build.VERSION.SDK_INT >= 31
              ? new MediaRecorder(reactContext)
              : new MediaRecorder();
      next.setAudioSource(MediaRecorder.AudioSource.MIC);
      next.setOutputFormat(MediaRecorder.OutputFormat.MPEG_4);
      next.setAudioEncoder(MediaRecorder.AudioEncoder.AAC);
      next.setAudioSamplingRate(44100);
      next.setAudioEncodingBitRate(128000);
      next.setOutputFile(recordingFile.getAbsolutePath());
      next.prepare();
      next.start();
      recorder = next;
      promise.resolve(true);
    } catch (Exception e) {
      releaseRecorder();
      promise.reject("E_RECORD", e.getMessage() != null ? e.getMessage() : "Could not start recording.");
    }
  }

  @ReactMethod
  public void stopRecording(Promise promise) {
    if (recorder == null || recordingFile == null) {
      promise.reject("E_IDLE", "No recording is in progress.");
      return;
    }
    File file = recordingFile;
    try {
      recorder.stop();
    } catch (Exception e) {
      releaseRecorder();
      if (file.exists()) {
        //noinspection ResultOfMethodCallIgnored
        file.delete();
      }
      promise.reject("E_RECORD", "Recording was too short. Please try again.");
      return;
    }
    releaseRecorder();
    if (!file.exists() || file.length() <= 0) {
      promise.reject("E_EMPTY", "Recorded file is empty. Please try recording again.");
      return;
    }
    WritableMap map = Arguments.createMap();
    map.putString("uri", "file://" + file.getAbsolutePath());
    map.putString("name", "Voice recording.m4a");
    promise.resolve(map);
  }

  @ReactMethod
  public void pickAudioFile(Promise promise) {
    Activity activity = getCurrentActivity();
    if (activity == null) {
      promise.reject("E_ACTIVITY", "Could not open the file picker.");
      return;
    }
    if (pickPromise != null) {
      pickPromise.reject("E_CANCELLED", "File picker was replaced.");
    }
    pickPromise = promise;
    Intent intent = new Intent(Intent.ACTION_OPEN_DOCUMENT);
    intent.addCategory(Intent.CATEGORY_OPENABLE);
    intent.setType("audio/*");
    intent.putExtra(Intent.EXTRA_MIME_TYPES, new String[] {"audio/*", "application/ogg"});
    try {
      activity.startActivityForResult(intent, PICK_AUDIO);
    } catch (Exception e) {
      pickPromise = null;
      promise.reject("E_PICKER", e.getMessage() != null ? e.getMessage() : "Could not open files.");
    }
  }

  @Override
  public void onActivityResult(Activity activity, int requestCode, int resultCode, @Nullable Intent data) {
    if (requestCode != PICK_AUDIO || pickPromise == null) {
      return;
    }
    Promise promise = pickPromise;
    pickPromise = null;
    if (resultCode != Activity.RESULT_OK || data == null || data.getData() == null) {
      promise.resolve(null);
      return;
    }
    Uri uri = data.getData();
    try {
      String name = queryName(uri);
      if (name == null || name.trim().isEmpty()) {
        name = "audio.m4a";
      }
      File dest = new File(reactContext.getCacheDir(), "picked_" + System.currentTimeMillis() + "_" + sanitize(name));
      copyUri(uri, dest);
      if (!dest.exists() || dest.length() <= 0) {
        promise.reject("E_COPY", "Could not copy the selected audio file.");
        return;
      }
      WritableMap map = Arguments.createMap();
      map.putString("uri", "file://" + dest.getAbsolutePath());
      map.putString("name", name);
      promise.resolve(map);
    } catch (Exception e) {
      promise.reject("E_PICKER", e.getMessage() != null ? e.getMessage() : "Could not read the audio file.");
    }
  }

  @Override
  public void onNewIntent(Intent intent) {}

  private void releaseRecorder() {
    if (recorder != null) {
      try {
        recorder.reset();
      } catch (Exception ignored) {
      }
      try {
        recorder.release();
      } catch (Exception ignored) {
      }
      recorder = null;
    }
    recordingFile = null;
  }

  private String queryName(Uri uri) {
    ContentResolver resolver = reactContext.getContentResolver();
    Cursor cursor = resolver.query(uri, new String[] {OpenableColumns.DISPLAY_NAME}, null, null, null);
    if (cursor == null) {
      return null;
    }
    try {
      if (cursor.moveToFirst()) {
        int idx = cursor.getColumnIndex(OpenableColumns.DISPLAY_NAME);
        if (idx >= 0) {
          return cursor.getString(idx);
        }
      }
    } finally {
      cursor.close();
    }
    return null;
  }

  private void copyUri(Uri uri, File dest) throws Exception {
    ContentResolver resolver = reactContext.getContentResolver();
    InputStream in = resolver.openInputStream(uri);
    if (in == null) {
      throw new Exception("Could not open the selected file.");
    }
    try (InputStream input = in; OutputStream output = new FileOutputStream(dest)) {
      byte[] buf = new byte[8192];
      int n;
      while ((n = input.read(buf)) > 0) {
        output.write(buf, 0, n);
      }
      output.flush();
    }
  }

  private String sanitize(String name) {
    return name.replaceAll("[^a-zA-Z0-9._-]", "_");
  }
}
