const {
  IOSConfig,
  withDangerousMod,
  withInfoPlist,
  withXcodeProject
} = require("expo/config-plugins");
const fs = require("fs");
const path = require("path");

/**
 * iOS 27 stops any app built with the iOS 27 SDK that hasn't adopted the
 * UIScene lifecycle. Expo 54's AppDelegate still makes its window at launch,
 * so this adds a one-scene manifest and a SceneDelegate that attaches that
 * same window to the scene. The AppDelegate is left as it is, so the dev
 * launcher (which needs the window at launch) keeps working.
 */
const FILE = "SceneDelegate.swift";

const SCENE_DELEGATE = `import UIKit

// Added by plugins/with-scene-lifecycle.js.
class SceneDelegate: UIResponder, UIWindowSceneDelegate {
  var window: UIWindow?

  func scene(
    _ scene: UIScene,
    willConnectTo session: UISceneSession,
    options connectionOptions: UIScene.ConnectionOptions
  ) {
    guard let windowScene = scene as? UIWindowScene,
          let window = (UIApplication.shared.delegate as? AppDelegate)?.window else { return }
    window.windowScene = windowScene
    window.makeKeyAndVisible()
    self.window = window

    // Links that opened the app arrive here instead of the app delegate.
    if let url = connectionOptions.urlContexts.first?.url {
      openURL(url)
    }
    if let activity = connectionOptions.userActivities.first {
      continueActivity(activity)
    }
  }

  func scene(_ scene: UIScene, openURLContexts URLContexts: Set<UIOpenURLContext>) {
    if let url = URLContexts.first?.url {
      openURL(url)
    }
  }

  func scene(_ scene: UIScene, continue userActivity: NSUserActivity) {
    continueActivity(userActivity)
  }

  private func openURL(_ url: URL) {
    _ = UIApplication.shared.delegate?.application?(UIApplication.shared, open: url, options: [:])
  }

  private func continueActivity(_ activity: NSUserActivity) {
    _ = UIApplication.shared.delegate?.application?(
      UIApplication.shared, continue: activity, restorationHandler: { _ in })
  }
}
`;

const withSceneManifest = (config) =>
  withInfoPlist(config, (mod) => {
    mod.modResults.UIApplicationSceneManifest = {
      UIApplicationSupportsMultipleScenes: false,
      UISceneConfigurations: {
        UIWindowSceneSessionRoleApplication: [
          {
            UISceneConfigurationName: "Default Configuration",
            UISceneDelegateClassName: "$(PRODUCT_MODULE_NAME).SceneDelegate"
          }
        ]
      }
    };
    return mod;
  });

const withSceneDelegateFile = (config) =>
  withDangerousMod(config, [
    "ios",
    (mod) => {
      const name = IOSConfig.XcodeUtils.getProjectName(
        mod.modRequest.projectRoot
      );
      fs.writeFileSync(
        path.join(mod.modRequest.platformProjectRoot, name, FILE),
        SCENE_DELEGATE
      );
      return mod;
    }
  ]);

const withSceneDelegateInProject = (config) =>
  withXcodeProject(config, (mod) => {
    const name = IOSConfig.XcodeUtils.getProjectName(
      mod.modRequest.projectRoot
    );
    const filepath = `${name}/${FILE}`;
    if (!mod.modResults.hasFile(filepath)) {
      IOSConfig.XcodeUtils.addBuildSourceFileToGroup({
        filepath,
        groupName: name,
        project: mod.modResults
      });
    }
    return mod;
  });

module.exports = (config) =>
  withSceneDelegateInProject(withSceneDelegateFile(withSceneManifest(config)));
