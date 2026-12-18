require 'json'

package = JSON.parse(File.read(File.join(__dir__, 'package.json')))

Pod::Spec.new do |s|
  s.name         = 'audio-studio'
  s.version      = package['version']
  s.summary      = package['description']
  s.license      = package['license']
  s.authors      = { 'News Editor' => 'dev@local' }
  s.homepage     = 'https://localhost/audio-studio'
  s.platform     = :ios, '15.1'
  s.source       = { :path => '.' }
  s.source_files = 'ios/*.{h,m,mm}'
  s.frameworks   = 'AVFoundation', 'UniformTypeIdentifiers', 'MobileCoreServices'

  if defined?(install_modules_dependencies) != nil
    install_modules_dependencies(s)
  else
    s.dependency 'React-Core'
  end
end
