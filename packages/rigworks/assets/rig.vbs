Set sh = CreateObject("WScript.Shell")
Set fso = CreateObject("Scripting.FileSystemObject")
sh.CurrentDirectory = fso.GetParentFolderName(WScript.ScriptFullName)

Set env = sh.Environment("PROCESS")
' env("NODE_USE_ENV_PROXY") = "1"
' env("HTTPS_PROXY") = "http://100.100.100.100:8080"
' env("HTTP_PROXY") = "http://100.100.100.100:8080"
' env("NO_PROXY") = "127.0.0.1,localhost"
' env("NODE_TLS_REJECT_UNAUTHORIZED") = "0"

' 0: hidden window, False: do not wait (rig keeps running)
sh.Run "cmd /c node index.mjs > rig.log 2>&1", 0, False
