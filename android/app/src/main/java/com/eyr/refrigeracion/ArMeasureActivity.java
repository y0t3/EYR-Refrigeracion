package com.eyr.refrigeracion;

import android.Manifest;
import android.app.Activity;
import android.content.Intent;
import android.content.pm.PackageManager;
import android.graphics.Canvas;
import android.graphics.Color;
import android.graphics.Paint;
import android.opengl.GLES11Ext;
import android.opengl.GLES20;
import android.opengl.GLSurfaceView;
import android.opengl.Matrix;
import android.os.Bundle;
import android.view.Gravity;
import android.view.View;
import android.view.WindowInsets;
import android.view.WindowManager;
import android.widget.Button;
import android.widget.FrameLayout;
import android.widget.LinearLayout;
import android.widget.TextView;
import com.google.ar.core.*;
import java.nio.ByteBuffer;
import java.nio.ByteOrder;
import java.nio.FloatBuffer;
import java.util.ArrayList;
import java.util.Locale;
import javax.microedition.khronos.egl.EGLConfig;
import javax.microedition.khronos.opengles.GL10;

/** Optional local AR measurement. No image capture, upload or cloud anchors. */
public class ArMeasureActivity extends Activity implements GLSurfaceView.Renderer {
    private GLSurfaceView surface;
    private Session session;
    private boolean installAsked, resumed, failed;
    private int retries, width, height, texture, program, posLoc, uvLoc;
    private final FloatBuffer quad=buffer(-1,-1,1,-1,-1,1,1,1), uv=buffer(0,0,0,0,0,0,0,0);
    private final ArrayList<Anchor> points=new ArrayList<>();
    private TextView status, values;
    private Button mark, use;
    private Marks overlay;
    private volatile boolean markRequested;
    private volatile boolean clearRequested, undoRequested;
    private long lastUpdate;
    private volatile double[] measurements=new double[0];
    private volatile Snapshot snapshot=new Snapshot(new float[0],new double[0],false);
    private final Locale locale=new Locale("es","AR");
    private static FloatBuffer buffer(float... v){FloatBuffer b=ByteBuffer.allocateDirect(v.length*4).order(ByteOrder.nativeOrder()).asFloatBuffer();b.put(v).position(0);return b;}
    private int dp(float n){return (int)(getResources().getDisplayMetrics().density*n+.5f);}
    @Override public void onCreate(Bundle b){
        super.onCreate(b);
        getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
        FrameLayout root=new FrameLayout(this);root.setBackgroundColor(0xff091e33);
        surface=new GLSurfaceView(this);surface.setEGLContextClientVersion(2);surface.setPreserveEGLContextOnPause(true);surface.setRenderer(this);
        root.addView(surface,new FrameLayout.LayoutParams(-1,-1));
        overlay=new Marks();root.addView(overlay,new FrameLayout.LayoutParams(-1,-1));
        LinearLayout top=new LinearLayout(this);top.setOrientation(1);top.setPadding(dp(12),dp(8),dp(12),dp(10));top.setBackgroundColor(0xdd091e33);
        TextView title=new TextView(this);title.setText("Medidor EYR · Cámara en vivo");title.setTextColor(Color.WHITE);title.setTextSize(20);top.addView(title);
        status=new TextView(this);status.setText("Comprobando compatibilidad…");status.setTextColor(0xffc2eaff);status.setTextSize(14);top.addView(status);
        values=new TextView(this);values.setTextColor(0xff75e7b0);values.setTextSize(15);values.setMaxLines(4);top.addView(values);
        FrameLayout.LayoutParams tp=new FrameLayout.LayoutParams(-1,-2,Gravity.TOP);root.addView(top,tp);
        LinearLayout bottom=new LinearLayout(this);bottom.setOrientation(1);bottom.setPadding(dp(10),dp(8),dp(10),dp(8));bottom.setBackgroundColor(0xdd091e33);
        TextView hint=new TextView(this);hint.setText("Apuntá con la cruz a cada extremo. Cada par es una medida distinta. Confirmá luego con cinta.");hint.setTextColor(Color.WHITE);hint.setTextSize(13);bottom.addView(hint);
        mark=button("⊕ Marcar primer punto",0xffff981c);mark.setEnabled(false);mark.setOnClickListener(v->{markRequested=true;});bottom.addView(mark);
        LinearLayout row=new LinearLayout(this);
        Button undo=button("Deshacer",0xff17658c);undo.setOnClickListener(v->undoRequested=true);
        Button reset=button("Limpiar",0xff17658c);reset.setOnClickListener(v->clearRequested=true);
        row.addView(undo,new LinearLayout.LayoutParams(0,-2,1));row.addView(reset,new LinearLayout.LayoutParams(0,-2,1));bottom.addView(row);
        LinearLayout row2=new LinearLayout(this);
        Button cancel=button("Volver",0xff17658c);cancel.setOnClickListener(v->finish());
        use=button("Usar medidas",0xff16845c);use.setEnabled(false);use.setOnClickListener(v->returnMeasures());
        row2.addView(cancel,new LinearLayout.LayoutParams(0,-2,1));row2.addView(use,new LinearLayout.LayoutParams(0,-2,1));bottom.addView(row2);
        root.addView(bottom,new FrameLayout.LayoutParams(-1,-2,Gravity.BOTTOM));
        root.setOnApplyWindowInsetsListener((v,i)->{
            if(android.os.Build.VERSION.SDK_INT>=30){android.graphics.Insets in=i.getInsets(WindowInsets.Type.systemBars()|WindowInsets.Type.displayCutout());v.setPadding(in.left,in.top,in.right,in.bottom);}
            else v.setPadding(0,i.getSystemWindowInsetTop(),0,i.getSystemWindowInsetBottom());
            return i;
        });
        setContentView(root);
    }
    private Button button(String text,int color){Button b=new Button(this);b.setText(text);b.setAllCaps(false);b.setTextColor(color==0xffff981c?0xff091e33:Color.WHITE);b.setBackgroundTintList(android.content.res.ColorStateList.valueOf(color));b.setMinHeight(dp(48));return b;}
    @Override protected void onResume(){super.onResume();resumed=true;startSession();}
    private void startSession(){
        if(!resumed||failed||isFinishing())return;
        if(session==null){
            try{
                ArCoreApk.Availability a=ArCoreApk.getInstance().checkAvailability(this);
                if(a.isTransient()&&retries++<15){status.setText("Comprobando compatibilidad…");status.postDelayed(this::startSession,250);return;}
                if(!a.isSupported()){fail("Este celular no admite ARCore o no se pudo comprobar la compatibilidad. Usá el medidor por foto.");return;}
                if(checkSelfPermission(Manifest.permission.CAMERA)!=PackageManager.PERMISSION_GRANTED){requestPermissions(new String[]{Manifest.permission.CAMERA},91);return;}
                if(ArCoreApk.getInstance().requestInstall(this,!installAsked)==ArCoreApk.InstallStatus.INSTALL_REQUESTED){installAsked=true;return;}
                session=new Session(this);
                Config c=new Config(session);c.setPlaneFindingMode(Config.PlaneFindingMode.HORIZONTAL_AND_VERTICAL);
                c.setFocusMode(Config.FocusMode.AUTO);
                if(session.isDepthModeSupported(Config.DepthMode.AUTOMATIC))c.setDepthMode(Config.DepthMode.AUTOMATIC);
                session.configure(c);
            }catch(Exception|LinkageError e){fail("No se pudo iniciar ARCore. Revisá Servicios de Google Play para RA o usá el medidor por foto.");return;}
        }
        try{session.resume();surface.onResume();}
        catch(Exception e){fail("No se pudo acceder a la cámara. Cerrá otras apps y volvé a intentar.");}
    }
    @Override public void onRequestPermissionsResult(int code,String[] permissions,int[] grants){
        super.onRequestPermissionsResult(code,permissions,grants);
        if(code==91){if(grants.length>0&&grants[0]==PackageManager.PERMISSION_GRANTED)startSession();else fail("Permití el acceso a la cámara para medir en vivo. También podés medir por foto.");}
    }
    @Override protected void onPause(){
        resumed=false;surface.onPause();
        if(session!=null)session.pause();
        super.onPause();
    }
    @Override protected void onDestroy(){
        if(session!=null){for(Anchor a:points)a.detach();points.clear();session.close();session=null;}
        super.onDestroy();
    }
    private void fail(String message){if(failed)return;failed=true;Intent i=new Intent();i.putExtra("error",message);setResult(RESULT_FIRST_USER,i);finish();}
    private void returnMeasures(){double[] m=measurements;if(m.length==0)return;Intent i=new Intent();i.putExtra("distances",m);setResult(RESULT_OK,i);finish();}
    private int shader(int kind,String source){int s=GLES20.glCreateShader(kind);GLES20.glShaderSource(s,source);GLES20.glCompileShader(s);int[] ok=new int[1];GLES20.glGetShaderiv(s,GLES20.GL_COMPILE_STATUS,ok,0);if(ok[0]==0)throw new IllegalStateException("Shader");return s;}
    @Override public void onSurfaceCreated(GL10 unused,EGLConfig config){
        try{
            int[] ids=new int[1];GLES20.glGenTextures(1,ids,0);texture=ids[0];GLES20.glBindTexture(GLES11Ext.GL_TEXTURE_EXTERNAL_OES,texture);
            GLES20.glTexParameteri(GLES11Ext.GL_TEXTURE_EXTERNAL_OES,GLES20.GL_TEXTURE_MIN_FILTER,GLES20.GL_LINEAR);
            GLES20.glTexParameteri(GLES11Ext.GL_TEXTURE_EXTERNAL_OES,GLES20.GL_TEXTURE_MAG_FILTER,GLES20.GL_LINEAR);
            GLES20.glTexParameteri(GLES11Ext.GL_TEXTURE_EXTERNAL_OES,GLES20.GL_TEXTURE_WRAP_S,GLES20.GL_CLAMP_TO_EDGE);
            GLES20.glTexParameteri(GLES11Ext.GL_TEXTURE_EXTERNAL_OES,GLES20.GL_TEXTURE_WRAP_T,GLES20.GL_CLAMP_TO_EDGE);
            int vs=shader(GLES20.GL_VERTEX_SHADER,"attribute vec2 p;attribute vec2 uv;varying vec2 v;void main(){gl_Position=vec4(p,0.,1.);v=uv;}");
            int fs=shader(GLES20.GL_FRAGMENT_SHADER,"#extension GL_OES_EGL_image_external : require\nprecision mediump float;uniform samplerExternalOES camera;varying vec2 v;void main(){gl_FragColor=texture2D(camera,v);}");
            program=GLES20.glCreateProgram();GLES20.glAttachShader(program,vs);GLES20.glAttachShader(program,fs);GLES20.glLinkProgram(program);
            int[] ok=new int[1];GLES20.glGetProgramiv(program,GLES20.GL_LINK_STATUS,ok,0);if(ok[0]==0)throw new IllegalStateException("Program");
            GLES20.glDeleteShader(vs);GLES20.glDeleteShader(fs);posLoc=GLES20.glGetAttribLocation(program,"p");uvLoc=GLES20.glGetAttribLocation(program,"uv");
        }catch(Exception e){runOnUiThread(()->fail("No se pudo preparar la imagen de realidad aumentada."));}
    }
    @Override public void onSurfaceChanged(GL10 unused,int w,int h){width=w;height=h;GLES20.glViewport(0,0,w,h);}
    private void cameraImage(Frame f){
        if(f.getTimestamp()==0)return;
        quad.position(0);uv.position(0);f.transformCoordinates2d(Coordinates2d.OPENGL_NORMALIZED_DEVICE_COORDINATES,quad,Coordinates2d.TEXTURE_NORMALIZED,uv);
        quad.position(0);uv.position(0);
        GLES20.glDisable(GLES20.GL_DEPTH_TEST);GLES20.glUseProgram(program);GLES20.glActiveTexture(GLES20.GL_TEXTURE0);
        GLES20.glBindTexture(GLES11Ext.GL_TEXTURE_EXTERNAL_OES,texture);GLES20.glUniform1i(GLES20.glGetUniformLocation(program,"camera"),0);
        GLES20.glVertexAttribPointer(posLoc,2,GLES20.GL_FLOAT,false,0,quad);GLES20.glEnableVertexAttribArray(posLoc);
        GLES20.glVertexAttribPointer(uvLoc,2,GLES20.GL_FLOAT,false,0,uv);GLES20.glEnableVertexAttribArray(uvLoc);
        GLES20.glDrawArrays(GLES20.GL_TRIANGLE_STRIP,0,4);GLES20.glDisableVertexAttribArray(posLoc);GLES20.glDisableVertexAttribArray(uvLoc);
    }
    private HitResult hit(Frame frame){
        for(HitResult h:frame.hitTest(width*.5f,height*.5f)){
            Trackable t=h.getTrackable();
            if(t instanceof Plane&&((Plane)t).isPoseInPolygon(h.getHitPose())&&t.getTrackingState()==TrackingState.TRACKING)return h;
            if(t instanceof DepthPoint&&t.getTrackingState()==TrackingState.TRACKING)return h;
        }return null;
    }
    private static double length(Pose a,Pose b){double x=a.tx()-b.tx(),y=a.ty()-b.ty(),z=a.tz()-b.tz();return Math.sqrt(x*x+y*y+z*z);}
    @Override public void onDrawFrame(GL10 unused){
        GLES20.glClearColor(0,0,0,1);GLES20.glClear(GLES20.GL_COLOR_BUFFER_BIT);
        Session s=session;if(s==null||width<=0||height<=0||failed||program==0)return;
        try{
            s.setCameraTextureName(texture);s.setDisplayGeometry(getWindowManager().getDefaultDisplay().getRotation(),width,height);
            Frame f=s.update();cameraImage(f);Camera c=f.getCamera();boolean tracking=c.getTrackingState()==TrackingState.TRACKING;
            if(clearRequested){clearRequested=false;for(Anchor a:points)a.detach();points.clear();}
            if(undoRequested){undoRequested=false;if(!points.isEmpty())points.remove(points.size()-1).detach();}
            HitResult h=tracking?hit(f):null;
            if(markRequested){markRequested=false;if(h!=null&&points.size()<30){
                boolean valid=points.size()%2==0||(points.get(points.size()-1).getTrackingState()==TrackingState.TRACKING&&length(points.get(points.size()-1).getPose(),h.getHitPose())>=.01);
                if(valid)points.add(h.createAnchor());
            }}
            float[] xy=new float[points.size()*2];java.util.Arrays.fill(xy,Float.NaN);
            float[] view=new float[16],proj=new float[16],vp=new float[16];
            c.getViewMatrix(view,0);c.getProjectionMatrix(proj,0,.05f,100f);Matrix.multiplyMM(vp,0,proj,0,view,0);
            ArrayList<Double> valid=new ArrayList<>();double[] ds=new double[points.size()/2];java.util.Arrays.fill(ds,Double.NaN);
            for(int i=0;i<points.size();i++){
                Anchor a=points.get(i);if(!tracking||a.getTrackingState()!=TrackingState.TRACKING)continue;
                Pose p=a.getPose();float[] v={p.tx(),p.ty(),p.tz(),1},out=new float[4];Matrix.multiplyMV(out,0,vp,0,v,0);
                if(out[3]>0){xy[i*2]=(out[0]/out[3]*.5f+.5f)*width;xy[i*2+1]=(.5f-out[1]/out[3]*.5f)*height;}
                if(i%2==1&&points.get(i-1).getTrackingState()==TrackingState.TRACKING){double d=length(points.get(i-1).getPose(),p);if(d>0&&d<=100){ds[i/2]=d;valid.add(d);}}
            }
            double[] out=new double[valid.size()];for(int i=0;i<out.length;i++)out[i]=valid.get(i);measurements=out;
            snapshot=new Snapshot(xy,ds,h!=null);long now=android.os.SystemClock.elapsedRealtime();
            if(now-lastUpdate>=100){lastUpdate=now;final boolean ready=h!=null&&points.size()<30;final int count=points.size();final String msg=!tracking?"Mové el celular suavemente y buscá buena luz.":h==null?"Buscando superficie. Apuntá a una pared con detalles.":count>=30?"Máximo 15 medidas. Guardá o limpiá.":"Superficie detectada. Marcá el extremo.";
                runOnUiThread(()->{if(isFinishing())return;status.setText(msg);mark.setEnabled(ready);mark.setText(count%2==0?"⊕ Marcar primer punto":"⊕ Marcar segundo punto");use.setEnabled(out.length>0);StringBuilder list=new StringBuilder();for(int i=0;i<ds.length;i++)if(Double.isFinite(ds[i])){if(list.length()>0)list.append("   ·   ");list.append(i+1).append(": ").append(String.format(locale,"%.2f m",ds[i]));}values.setText(list);overlay.invalidate();});
            }
        }catch(Exception e){runOnUiThread(()->fail("Se interrumpió la cámara en vivo. Volvé a abrir el medidor o usá una foto."));}
    }
    private static class Snapshot{final float[] xy;final double[] ds;final boolean ready;Snapshot(float[] x,double[] d,boolean r){xy=x;ds=d;ready=r;}}
    private class Marks extends View{
        private final Paint p=new Paint(Paint.ANTI_ALIAS_FLAG);
        Marks(){super(ArMeasureActivity.this);setClickable(false);}
        @Override protected void onDraw(Canvas c){
            Snapshot sn=snapshot;float cx=getWidth()/2f,cy=getHeight()/2f;p.setColor(sn.ready?0xff73e5b7:Color.WHITE);p.setStrokeWidth(dp(2));
            c.drawLine(cx-dp(17),cy,cx-dp(5),cy,p);c.drawLine(cx+dp(5),cy,cx+dp(17),cy,p);c.drawLine(cx,cy-dp(17),cx,cy-dp(5),p);c.drawLine(cx,cy+dp(5),cx,cy+dp(17),p);
            for(int i=0;i<sn.xy.length/2;i++){
                float x=sn.xy[2*i],y=sn.xy[2*i+1];if(!Float.isFinite(x)||!Float.isFinite(y))continue;
                p.setColor(0xffffbd45);p.setStrokeWidth(dp(3));
                if(i%2==1&&Float.isFinite(sn.xy[2*i-2])&&Float.isFinite(sn.xy[2*i-1])){
                    float x1=sn.xy[2*i-2],y1=sn.xy[2*i-1];c.drawLine(x1,y1,x,y,p);
                    if(Double.isFinite(sn.ds[i/2])){String label=String.format(locale,"%.2f m",sn.ds[i/2]);float mx=(x+x1)/2,my=(y+y1)/2;p.setTextSize(dp(16));p.setTextAlign(Paint.Align.CENTER);float w=p.measureText(label)/2+dp(8);p.setColor(0xdd091e33);c.drawRoundRect(mx-w,my-dp(24),mx+w,my+dp(3),dp(6),dp(6),p);p.setColor(0xffffdc75);c.drawText(label,mx,my-dp(5),p);}
                }
                p.setColor(Color.WHITE);c.drawCircle(x,y,dp(6),p);p.setColor(0xffffbd45);c.drawCircle(x,y,dp(4),p);
            }
        }
    }
}
