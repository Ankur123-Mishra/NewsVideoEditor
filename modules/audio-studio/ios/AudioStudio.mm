#import "AudioStudio.h"

#import <AVFoundation/AVFoundation.h>
#import <MobileCoreServices/MobileCoreServices.h>
#import <React/RCTUtils.h>
#import <UniformTypeIdentifiers/UniformTypeIdentifiers.h>
#import <UIKit/UIKit.h>

@interface AudioStudio () <UIDocumentPickerDelegate>
@property(nonatomic, strong) AVAudioRecorder *recorder;
@property(nonatomic, strong) NSURL *recordingURL;
@property(nonatomic, copy) RCTPromiseResolveBlock pickResolve;
@property(nonatomic, copy) RCTPromiseRejectBlock pickReject;
@end

@implementation AudioStudio

RCT_EXPORT_MODULE(AudioStudio);

+ (BOOL)requiresMainQueueSetup
{
  return YES;
}

- (dispatch_queue_t)methodQueue
{
  return dispatch_get_main_queue();
}

RCT_EXPORT_METHOD(startRecording : (RCTPromiseResolveBlock)resolve rejecter : (RCTPromiseRejectBlock)reject)
{
  if (self.recorder.isRecording) {
    reject(@"E_BUSY", @"A recording is already in progress.", nil);
    return;
  }

  AVAudioSession *session = [AVAudioSession sharedInstance];
  [session requestRecordPermission:^(BOOL granted) {
    dispatch_async(dispatch_get_main_queue(), ^{
      if (!granted) {
        reject(@"E_PERMISSION", @"Microphone permission is required to record voice.", nil);
        return;
      }

      NSError *error = nil;
      [session setCategory:AVAudioSessionCategoryPlayAndRecord
               withOptions:AVAudioSessionCategoryOptionDefaultToSpeaker |
                           AVAudioSessionCategoryOptionAllowBluetooth
                     error:&error];
      [session setActive:YES error:&error];
      if (error) {
        reject(@"E_SESSION", error.localizedDescription, error);
        return;
      }

      NSString *name =
          [NSString stringWithFormat:@"voice_%.0f.m4a", [[NSDate date] timeIntervalSince1970] * 1000];
      NSURL *url = [NSURL fileURLWithPath:[NSTemporaryDirectory() stringByAppendingPathComponent:name]];
      NSDictionary *settings = @{
        AVFormatIDKey : @(kAudioFormatMPEG4AAC),
        AVSampleRateKey : @44100,
        AVNumberOfChannelsKey : @1,
        AVEncoderAudioQualityKey : @(AVAudioQualityHigh),
      };

      self.recorder = [[AVAudioRecorder alloc] initWithURL:url settings:settings error:&error];
      if (error || !self.recorder) {
        reject(@"E_RECORD", error.localizedDescription ?: @"Could not start recording.", error);
        return;
      }
      self.recordingURL = url;
      [self.recorder prepareToRecord];
      if (![self.recorder record]) {
        self.recorder = nil;
        self.recordingURL = nil;
        reject(@"E_RECORD", @"Could not start recording.", nil);
        return;
      }
      resolve(@YES);
    });
  }];
}

RCT_EXPORT_METHOD(stopRecording : (RCTPromiseResolveBlock)resolve rejecter : (RCTPromiseRejectBlock)reject)
{
  if (!self.recorder) {
    reject(@"E_IDLE", @"No recording is in progress.", nil);
    return;
  }

  NSURL *url = self.recordingURL;
  NSTimeInterval duration = self.recorder.currentTime;
  [self.recorder stop];
  self.recorder = nil;
  self.recordingURL = nil;

  [[AVAudioSession sharedInstance] setActive:NO
                                 withOptions:AVAudioSessionSetActiveOptionNotifyOthersOnDeactivation
                                       error:nil];

  NSDictionary *attrs = [[NSFileManager defaultManager] attributesOfItemAtPath:url.path error:nil];
  unsigned long long size = [attrs fileSize];
  if (!url || duration < 0.3 || size == 0) {
    if (url) {
      [[NSFileManager defaultManager] removeItemAtURL:url error:nil];
    }
    reject(@"E_SHORT", @"Recording was too short. Please try again.", nil);
    return;
  }

  resolve(@{
    @"uri" : url.absoluteString,
    @"name" : @"Voice recording.m4a",
  });
}

RCT_EXPORT_METHOD(pickAudioFile : (RCTPromiseResolveBlock)resolve rejecter : (RCTPromiseRejectBlock)reject)
{
  if (self.pickResolve) {
    self.pickReject(@"E_CANCELLED", @"File picker was replaced.", nil);
  }
  self.pickResolve = resolve;
  self.pickReject = reject;

  UIViewController *presenter = RCTPresentedViewController();
  if (!presenter) {
    self.pickResolve = nil;
    self.pickReject = nil;
    reject(@"E_ACTIVITY", @"Could not open the file picker.", nil);
    return;
  }

  UIDocumentPickerViewController *picker;
  if (@available(iOS 14.0, *)) {
    picker = [[UIDocumentPickerViewController alloc] initForOpeningContentTypes:@[ UTTypeAudio ]
                                                                         asCopy:YES];
  } else {
    picker = [[UIDocumentPickerViewController alloc]
        initWithDocumentTypes:@[ (NSString *)kUTTypeAudio ]
                       inMode:UIDocumentPickerModeImport];
  }
  picker.delegate = self;
  picker.allowsMultipleSelection = NO;
  [presenter presentViewController:picker animated:YES completion:nil];
}

- (void)documentPickerWasCancelled:(UIDocumentPickerViewController *)controller
{
  RCTPromiseResolveBlock resolve = self.pickResolve;
  self.pickResolve = nil;
  self.pickReject = nil;
  if (resolve) {
    resolve([NSNull null]);
  }
}

- (void)documentPicker:(UIDocumentPickerViewController *)controller
    didPickDocumentsAtURLs:(NSArray<NSURL *> *)urls
{
  RCTPromiseResolveBlock resolve = self.pickResolve;
  RCTPromiseRejectBlock reject = self.pickReject;
  self.pickResolve = nil;
  self.pickReject = nil;
  if (!resolve) {
    return;
  }

  NSURL *url = urls.firstObject;
  if (!url) {
    resolve([NSNull null]);
    return;
  }

  BOOL accessed = [url startAccessingSecurityScopedResource];
  NSString *fileName = url.lastPathComponent.length ? url.lastPathComponent : @"audio.m4a";
  NSString *destName =
      [NSString stringWithFormat:@"picked_%.0f_%@", [[NSDate date] timeIntervalSince1970] * 1000, fileName];
  NSURL *dest = [NSURL fileURLWithPath:[NSTemporaryDirectory() stringByAppendingPathComponent:destName]];
  NSError *error = nil;
  [[NSFileManager defaultManager] removeItemAtURL:dest error:nil];
  BOOL copied = [[NSFileManager defaultManager] copyItemAtURL:url toURL:dest error:&error];
  if (accessed) {
    [url stopAccessingSecurityScopedResource];
  }
  if (!copied) {
    reject(@"E_COPY", error.localizedDescription ?: @"Could not copy the selected audio file.", error);
    return;
  }

  resolve(@{
    @"uri" : dest.absoluteString,
    @"name" : fileName,
  });
}

@end
