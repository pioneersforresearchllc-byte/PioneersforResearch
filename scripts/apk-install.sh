P=com.pioneersresearch.app
one() { tr '\n' ' '; }
echo "RESULT android $(adb shell getprop ro.build.version.release)"
echo "RESULT old: $(adb install old.apk 2>&1 | one)"
echo "RESULT previous over old: $(adb install -r prev.apk 2>&1 | one)"
echo "RESULT new beside old: $(adb install new.apk 2>&1 | one)"
adb logcat -c
adb shell monkey -p $P.test -c android.intent.category.LAUNCHER 1 >/dev/null 2>&1
sleep 15
echo "RESULT running pid: $(adb shell pidof $P.test)"
echo "RESULT crashes: $(adb logcat -d | grep -c 'FATAL EXCEPTION')"
echo "RESULT packages: $(adb shell pm list packages | grep pioneers | one)"
adb exec-out screencap -p > shot.png
