P=com.pioneersresearch.app
echo "RESULT android $(adb shell getprop ro.build.version.release)"
echo "RESULT clean: $(adb install new.apk 2>&1 | tail -1)"
adb logcat -c
adb shell monkey -p $P -c android.intent.category.LAUNCHER 1 >/dev/null 2>&1
sleep 15
echo "RESULT running pid: $(adb shell pidof $P)"
echo "RESULT crashes: $(adb logcat -d | grep -c 'FATAL EXCEPTION')"
adb uninstall $P
echo "RESULT old: $(adb install old.apk 2>&1 | tail -1)"
echo "RESULT new over old: $(adb install -r new.apk 2>&1 | tail -1)"
adb uninstall $P
echo "RESULT new after uninstall: $(adb install new.apk 2>&1 | tail -1)"
